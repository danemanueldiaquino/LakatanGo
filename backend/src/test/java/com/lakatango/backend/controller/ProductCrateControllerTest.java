package com.lakatango.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.ApiExceptionHandler;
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

@WebMvcTest(controllers = ProductCrateController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class ProductCrateControllerTest {

    private static final Long PRODUCT_ID = 10L;
    private static final Long CRATE_ID = 20L;
    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ProductCrateService productCrateService;

    @MockitoBean
    private ProductService productService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void registersCrateAndReturnsCreatedResponse() throws Exception {
        when(productCrateService.registerCrate(PRODUCT_ID, new BigDecimal("28.57")))
                .thenReturn(crate(ProductCrate.Status.AVAILABLE));

        mockMvc.perform(post(cratesPath())
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"weightKg":28.57}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(CRATE_ID))
                .andExpect(jsonPath("$.productId").value(PRODUCT_ID))
                .andExpect(jsonPath("$.weightKg").value(28.57))
                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void registersMultipleCratesAndReturnsUpdatedAvailableCount() throws Exception {
        List<BigDecimal> weights = List.of(
                new BigDecimal("22.50"),
                new BigDecimal("23.75"),
                new BigDecimal("24.25"));
        when(productCrateService.countAvailableCrates(PRODUCT_ID)).thenReturn(6L);

        mockMvc.perform(post(cratesPath() + "/batch")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"weightsKg":[22.50,23.75,24.25]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(6));

        verify(productCrateService).registerCrates(PRODUCT_ID, weights);
        verify(productCrateService).countAvailableCrates(PRODUCT_ID);
    }

    @Test
    void retrievesAllCratesForProduct() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());
        when(productCrateService.getCratesForProduct(PRODUCT_ID))
                .thenReturn(List.of(crate(ProductCrate.Status.AVAILABLE)));

        mockMvc.perform(get(cratesPath())
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(CRATE_ID))
                .andExpect(jsonPath("$[0].productId").value(PRODUCT_ID));
    }

    @Test
    void retrievesAvailableCratesForProduct() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());
        when(productCrateService.getAvailableCratesForProduct(PRODUCT_ID))
                .thenReturn(List.of(crate(ProductCrate.Status.AVAILABLE)));

        mockMvc.perform(get(cratesPath() + "/available")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("AVAILABLE"));
    }

    @Test
    void countsAvailableCratesForProduct() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());
        when(productCrateService.countAvailableCrates(PRODUCT_ID)).thenReturn(3L);

        mockMvc.perform(get(cratesPath() + "/count")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(3));
    }

    @Test
    void retrievesCrateScopedToProduct() throws Exception {
        when(productCrateService.getCrateByIdAndProductId(CRATE_ID, PRODUCT_ID))
                .thenReturn(crate(ProductCrate.Status.AVAILABLE));

        mockMvc.perform(get(cratesPath() + "/" + CRATE_ID)
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(CRATE_ID))
                .andExpect(jsonPath("$.productId").value(PRODUCT_ID));
    }

    @Test
    void acceptsEachValidCrateStatusString() throws Exception {
        when(productCrateService.getCrateByIdAndProductId(CRATE_ID, PRODUCT_ID))
                .thenReturn(crate(ProductCrate.Status.AVAILABLE));
        when(productCrateService.updateCrateStatus(any(), any()))
                .thenAnswer(invocation -> {
                    ProductCrate.Status status = invocation.getArgument(1);
                    return crate(status);
                });

        for (ProductCrate.Status crateStatus : ProductCrate.Status.values()) {
            mockMvc.perform(patch(cratesPath() + "/" + CRATE_ID + "/status")
                            .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"status\":\"" + crateStatus.name() + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(crateStatus.name()));
        }
    }

    @Test
    void doesNotUpdateCrateThatDoesNotBelongToProductInPath() throws Exception {
        when(productCrateService.getCrateByIdAndProductId(CRATE_ID, PRODUCT_ID))
                .thenThrow(new EntityNotFoundException("Crate missing"));

        mockMvc.perform(patch(cratesPath() + "/" + CRATE_ID + "/status")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"SOLD"}
                                """))
                .andExpect(status().isNotFound());

        verify(productCrateService, never()).updateCrateStatus(any(), any());
    }

    @Test
    void rejectsNullOrNonPositiveWeightWithoutCallingService() throws Exception {
        mockMvc.perform(post(cratesPath())
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"weightKg":null}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Crate weight must be greater than zero."));

        mockMvc.perform(post(cratesPath())
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"weightKg":0}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Crate weight must be greater than zero."));

        verify(productCrateService, never()).registerCrate(any(), any());
    }

    @Test
    void rejectsInvalidStatusValues() throws Exception {
        mockMvc.perform(patch(cratesPath() + "/" + CRATE_ID + "/status")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"UNKNOWN"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "Crate status must be AVAILABLE, RESERVED, or SOLD."));

        for (String invalidBody : List.of(
                "{\"status\":0}",
                "{\"status\":1}",
                "{\"status\":2}",
                "{\"status\":null}",
                "{}")) {
            mockMvc.perform(patch(cratesPath() + "/" + CRATE_ID + "/status")
                            .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidBody))
                    .andExpect(status().isBadRequest());
        }

        verify(productCrateService, never()).updateCrateStatus(any(), any());
    }

    @Test
    void returnsNotFoundForMissingProductOrCrate() throws Exception {
        when(productService.getProductById(PRODUCT_ID))
                .thenThrow(new EntityNotFoundException("Product missing"));
        when(productCrateService.getCrateByIdAndProductId(CRATE_ID, PRODUCT_ID))
                .thenThrow(new EntityNotFoundException("Crate missing"));

        mockMvc.perform(get(cratesPath() + "/count")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(
                        "The requested product or crate was not found."));

        mockMvc.perform(get(cratesPath() + "/" + CRATE_ID)
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsUnauthenticatedRequest() throws Exception {
        mockMvc.perform(get(cratesPath()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsCustomerFromAdminEndpoints() throws Exception {
        mockMvc.perform(get(cratesPath())
                        .header("Authorization", bearerToken("customer@example.com", "CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(post(cratesPath() + "/batch")
                        .header("Authorization", bearerToken("customer@example.com", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"weightsKg\":[20.00]}"))
                .andExpect(status().isForbidden());

        verify(productCrateService, never()).registerCrates(any(), any());
    }

    @Test
    void permitsAdminOnAdminEndpoints() throws Exception {
        when(productService.getProductById(PRODUCT_ID)).thenReturn(product());
        when(productCrateService.getCratesForProduct(PRODUCT_ID)).thenReturn(List.of());

        mockMvc.perform(get(cratesPath())
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    private String bearerToken(String email, String role) {
        User tokenUser = user(email, role);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user(email, role)));
        return "Bearer " + jwtService.generateToken(tokenUser);
    }

    private static String cratesPath() {
        return "/api/admin/products/" + PRODUCT_ID + "/crates";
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
        return product;
    }

    private static ProductCrate crate(ProductCrate.Status status) {
        ProductCrate crate = new ProductCrate();
        crate.setId(CRATE_ID);
        crate.setProduct(product());
        crate.setWeightKg(new BigDecimal("28.57"));
        crate.setStatus(status);
        crate.setCreatedAt(OffsetDateTime.parse("2026-01-02T03:04:05Z"));
        return crate;
    }
}
