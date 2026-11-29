package com.lakatango.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.entities.ProductGrade;
import com.lakatango.backend.exception.ApiExceptionHandler;
import com.lakatango.backend.repository.ProductGradeRepository;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.ProductCrateService;
import com.lakatango.backend.service.ProductService;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = ProductController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class ProductControllerTest {

    private static final Long PRODUCT_ID = 10L;
    private static final Long GRADE_ID = 2L;
    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ProductService productService;

    @MockitoBean
    private ProductCrateService productCrateService;

    @MockitoBean
    private ProductGradeRepository productGradeRepository;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void listsAvailableProductsAsResponseDtos() throws Exception {
        when(productService.getAvailableProducts()).thenReturn(List.of(product()));

        mockMvc.perform(get("/api/products")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(PRODUCT_ID))
                .andExpect(jsonPath("$[0].name").value("Mango"))
                .andExpect(jsonPath("$[0].pricePerKilogram").value(125.50))
                .andExpect(jsonPath("$[0].unit").value("kg"))
                .andExpect(jsonPath("$[0].gradeId").value(GRADE_ID))
                .andExpect(jsonPath("$[0].gradeName").value("Premium"))
                .andExpect(jsonPath("$[0].minimumOrderQuantity").value(2))
                .andExpect(jsonPath("$[0].availableStock").value(4))
                .andExpect(jsonPath("$[0].isAvailable").value(true))
                .andExpect(jsonPath("$[0].crates").doesNotExist())
                .andExpect(jsonPath("$[0].orderItems").doesNotExist())
                .andExpect(jsonPath("$[0].stockQuantity").doesNotExist());
    }

    @Test
    void retrievesProductById() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());

        mockMvc.perform(get("/api/products/" + PRODUCT_ID)
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(PRODUCT_ID))
                .andExpect(jsonPath("$.gradeCode").value("PREMIUM"));
    }

    @Test
    void customersCanRetrieveAvailableCratesForAvailableProducts() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());
        when(productCrateService.getAvailableCratesForProduct(PRODUCT_ID))
                .thenReturn(List.of(availableCrate()));

        mockMvc.perform(get("/api/products/" + PRODUCT_ID + "/crates/available")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(91L))
                .andExpect(jsonPath("$[0].productId").value(PRODUCT_ID))
                .andExpect(jsonPath("$[0].weightKg").value(12.5))
                .andExpect(jsonPath("$[0].status").value("AVAILABLE"));
    }

    @Test
    void rejectsAdminsFromCustomerCrateSelectionEndpoint() throws Exception {
        mockMvc.perform(get("/api/products/" + PRODUCT_ID + "/crates/available")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isForbidden());

        verify(productService, never()).getProductById(PRODUCT_ID);
        verify(productCrateService, never()).getAvailableCratesForProduct(PRODUCT_ID);
    }

    @Test
    void doesNotReturnCratesForUnavailableProducts() throws Exception {
        Product unavailable = product();
        unavailable.setIsAvailable(false);
        when(productService.getProductById(PRODUCT_ID)).thenReturn(unavailable);

        mockMvc.perform(get("/api/products/" + PRODUCT_ID + "/crates/available")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        verify(productCrateService, never()).getAvailableCratesForProduct(PRODUCT_ID);
    }

    @Test
    void returnsNotFoundWhenProductDoesNotExist() throws Exception {
        when(productService.getProductById(PRODUCT_ID))
                .thenThrow(new EntityNotFoundException("Product missing"));

        mockMvc.perform(get("/api/products/" + PRODUCT_ID)
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isNotFound());
    }

    @Test
    void searchesAvailableProductsAndFiltersByGrade() throws Exception {
        when(productService.searchAvailableProductsByName("mango"))
                .thenReturn(List.of(product()));
        when(productService.getAvailableProductsByGradeId(GRADE_ID))
                .thenReturn(List.of(product()));

        mockMvc.perform(get("/api/products/search")
                        .param("name", " mango ")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Mango"));

        mockMvc.perform(get("/api/products/grades/" + GRADE_ID)
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].gradeId").value(GRADE_ID));

        verify(productService).searchAvailableProductsByName("mango");
        verify(productService).getAvailableProductsByGradeId(GRADE_ID);
    }

    @Test
    void createsProductAsAdminWithoutAcceptingStockChanges() throws Exception {
        Product createdProduct = product();
        createdProduct.setStockQuantity(0);
        createdProduct.setIsAvailable(false);
        when(productService.createProduct(
                "Mango",
                "Fresh mangoes",
                new BigDecimal("125.50"),
                "kg",
                GRADE_ID,
                2,
                null)).thenReturn(createdProduct);

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mango",
                                  "description": "Fresh mangoes",
                                  "pricePerKilogram": 125.50,
                                  "unit": "kg",
                                  "gradeId": 2,
                                  "minimumOrderQuantity": 2,
                                  "stockQuantity": 99
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(PRODUCT_ID))
                .andExpect(jsonPath("$.availableStock").value(0))
                .andExpect(jsonPath("$.isAvailable").value(false))
                .andExpect(jsonPath("$.stockQuantity").doesNotExist())
                .andExpect(jsonPath("$.crates").doesNotExist());

        verify(productService).createProduct(
                "Mango",
                "Fresh mangoes",
                new BigDecimal("125.50"),
                "kg",
                GRADE_ID,
                2,
                null);
    }

    @Test
    void createsProductWithInitialCratesAsAdmin() throws Exception {
        Product createdProduct = product();
        createdProduct.setStockQuantity(3);
        createdProduct.setIsAvailable(false);
        List<BigDecimal> weights = List.of(
                new BigDecimal("21.50"),
                new BigDecimal("23.25"),
                new BigDecimal("24.00"));
        when(productService.createProduct(
                "Mango",
                "Fresh mangoes",
                new BigDecimal("125.50"),
                "kg",
                GRADE_ID,
                2,
                weights)).thenReturn(createdProduct);

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mango",
                                  "description": "Fresh mangoes",
                                  "pricePerKilogram": 125.50,
                                  "unit": "kg",
                                  "gradeId": 2,
                                  "minimumOrderQuantity": 2,
                                  "stockQuantity": 99,
                                  "initialCrateWeightsKg": [21.50, 23.25, 24.00]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.availableStock").value(3));

        verify(productService).createProduct(
                "Mango",
                "Fresh mangoes",
                new BigDecimal("125.50"),
                "kg",
                GRADE_ID,
                2,
                weights);
    }

    @Test
    void retrievesAllProductsAsAdmin() throws Exception {
        when(productService.getAllProducts()).thenReturn(List.of(product()));

        mockMvc.perform(get("/api/admin/products")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(PRODUCT_ID));
    }

    @Test
    void retrievesProductGradesAsAdmin() throws Exception {
        ProductGrade grade = new ProductGrade();
        grade.setId(GRADE_ID);
        grade.setCode("PREMIUM");
        grade.setName("Premium");
        grade.setDescription("Top quality fruit");
        grade.setIsActive(true);
        when(productGradeRepository.findAll()).thenReturn(List.of(grade));

        mockMvc.perform(get("/api/admin/product-grades")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(GRADE_ID))
                .andExpect(jsonPath("$[0].code").value("PREMIUM"))
                .andExpect(jsonPath("$[0].name").value("Premium"))
                .andExpect(jsonPath("$[0].description").value("Top quality fruit"))
                .andExpect(jsonPath("$[0].isActive").value(true));
    }

    @Test
    void updatesProductAsAdmin() throws Exception {
        when(productService.updateProduct(
                PRODUCT_ID,
                "Mango",
                "Updated description",
                new BigDecimal("130.00"),
                "kg",
                GRADE_ID,
                3)).thenReturn(product());

        mockMvc.perform(put("/api/admin/products/" + PRODUCT_ID)
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mango",
                                  "description": "Updated description",
                                  "pricePerKilogram": 130.00,
                                  "unit": "kg",
                                  "gradeId": 2,
                                  "minimumOrderQuantity": 3
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mango"));
    }

    @Test
    void updatesAvailabilityAsAdmin() throws Exception {
        Product available = product();
        available.setIsAvailable(false);
        when(productService.updateProductAvailability(PRODUCT_ID, false)).thenReturn(available);

        mockMvc.perform(patch("/api/admin/products/" + PRODUCT_ID + "/availability")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"isAvailable":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false));
    }

    @Test
    void rejectsCustomersFromAdminManagementEndpoints() throws Exception {
        String customerToken = bearerToken("buyer@example.com", "CUSTOMER");

        mockMvc.perform(get("/api/admin/products")
                        .header("Authorization", customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/products/" + PRODUCT_ID)
                        .header("Authorization", customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/products/" + PRODUCT_ID + "/availability")
                        .header("Authorization", customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"isAvailable":true}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/product-grades")
                        .header("Authorization", customerToken))
                .andExpect(status().isForbidden());

        verify(productService, never()).getAllProducts();
        verify(productGradeRepository, never()).findAll();
        verify(productService, never()).createProduct(
                any(), any(), any(), any(), any(), any(), any());
        verify(productService, never()).updateProduct(any(), any(), any(), any(), any(), any(), any());
        verify(productService, never()).updateProductAvailability(any(), anyBoolean());
    }

    @Test
    void rejectsUnauthenticatedCatalogAndAdminRequests() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/products/" + PRODUCT_ID + "/crates/available"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/product-grades"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsBadRequestForInvalidProductData() throws Exception {
        when(productService.createProduct(
                eq("Mango"),
                eq(null),
                eq(BigDecimal.ZERO),
                eq("kg"),
                eq(GRADE_ID),
                eq(1),
                eq(null)))
                .thenThrow(new IllegalArgumentException(
                        "Product price per kilogram must be greater than zero."));

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mango",
                                  "pricePerKilogram": 0,
                                  "unit": "kg",
                                  "gradeId": 2,
                                  "minimumOrderQuantity": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Product price per kilogram must be greater than zero."));

        mockMvc.perform(patch("/api/admin/products/" + PRODUCT_ID + "/availability")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsMalformedRequestBodies() throws Exception {
        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"pricePerKilogram":"not-a-number"}
                                """))
                .andExpect(status().isBadRequest());
    }

    private String bearerToken(String email, String role) {
        User tokenUser = user(email, role);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user(email, role)));
        return "Bearer " + jwtService.generateToken(tokenUser);
    }

    private static String createRandomSecret() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }

    private static User user(String email, String role) {
        User user = new User();
        user.setId(42L);
        user.setEmail(email);
        user.setName("Test user");
        user.setPassword("stored-hash");
        user.setRole(role);
        return user;
    }

    private static Product product() {
        Product product = new Product();
        product.setId(PRODUCT_ID);
        product.setName("Mango");
        product.setDescription("Fresh mangoes");
        product.setPrice(new BigDecimal("125.50"));
        product.setUnit("kg");
        product.setStockQuantity(4);
        product.setIsAvailable(true);
        product.setMinimumOrderQuantity(2);
        ProductGrade grade = new ProductGrade();
        grade.setId(GRADE_ID);
        grade.setCode("PREMIUM");
        grade.setName("Premium");
        product.setGrade(grade);
        return product;
    }

    private static ProductCrate availableCrate() {
        ProductCrate crate = new ProductCrate();
        crate.setId(91L);
        crate.setProduct(product());
        crate.setWeightKg(new BigDecimal("12.50"));
        crate.setStatus(ProductCrate.Status.AVAILABLE);
        crate.setCreatedAt(OffsetDateTime.parse("2026-01-01T00:00:00Z"));
        return crate;
    }
}
