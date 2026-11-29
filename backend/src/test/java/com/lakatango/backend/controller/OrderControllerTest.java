package com.lakatango.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.lakatango.backend.config.SecurityConfig;
import com.lakatango.backend.dto.CreateOrderRequest;
import com.lakatango.backend.dto.CustomerDashboardResponse;
import com.lakatango.backend.dto.DeliveryScheduleRequest;
import com.lakatango.backend.dto.OrderResponse;
import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.exception.ApiExceptionHandler;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.security.DatabaseUserDetailsService;
import com.lakatango.backend.security.JwtService;
import com.lakatango.backend.service.OrderService;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = OrderController.class)
@Import({
        SecurityConfig.class,
        JwtService.class,
        DatabaseUserDetailsService.class,
        ApiExceptionHandler.class
})
class OrderControllerTest {

    private static final String TEST_SECRET = createRandomSecret();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private OrderService orderService;

    @MockitoBean
    private UserRepository userRepository;

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_SECRET);
    }

    @Test
    void customerCannotMarkOrderPaid() throws Exception {
        mockMvc.perform(patch("/api/admin/orders/100/payment/paid")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isForbidden());

        verify(orderService, never()).markOrderPaid(100L);
    }

    @Test
    void customerCannotScheduleDelivery() throws Exception {
        mockMvc.perform(post("/api/admin/orders/100/delivery")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"expectedDeliveryDate":"2026-12-04","deliveryNotes":"Call first"}
                                """))
                .andExpect(status().isForbidden());

        verify(orderService, never()).scheduleDelivery(
                eq(100L), any(DeliveryScheduleRequest.class));
    }

    @Test
    void administratorCanScheduleAnOrder() throws Exception {
        Order order = new Order();
        order.setId(100L);
        order.setStatus("APPROVED");
        order.setExpectedDeliveryDate(LocalDate.of(2026, 12, 4));
        order.setDeliveryStatus("SCHEDULED");
        order.setDeliveryNotes("Call first");
        order.setOrderItems(List.of());
        when(orderService.scheduleDelivery(eq(100L), any(DeliveryScheduleRequest.class)))
                .thenReturn(OrderResponse.from(order));

        mockMvc.perform(post("/api/admin/orders/100/delivery")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"expectedDeliveryDate":"2026-12-04","deliveryNotes":"Call first"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryStatus").value("SCHEDULED"))
                .andExpect(jsonPath("$.expectedDeliveryDate").value("2026-12-04"))
                .andExpect(jsonPath("$.deliveryNotes").value("Call first"));

        verify(orderService).scheduleDelivery(eq(100L), any(DeliveryScheduleRequest.class));
    }

    @Test
    void adminCanMarkOrderPaid() throws Exception {
        Order order = new Order();
        order.setId(100L);
        order.setTotalPrice(new BigDecimal("25.00"));
        order.setStatus("PENDING");
        order.setPaymentMethod("GCASH");
        order.setPaymentStatus("PAID");
        order.setGcashReferenceNumber("1234567890123");
        order.setOrderItems(List.of());
        when(orderService.markOrderPaid(100L)).thenReturn(OrderResponse.from(order));

        mockMvc.perform(patch("/api/admin/orders/100/payment/paid")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.paymentMethod").value("GCASH"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.gcashReferenceNumber").value("1234567890123"));

        verify(orderService).markOrderPaid(100L);
    }

    @Test
    void customerSubmitsGcashReferenceForTheirAuthenticatedOrder() throws Exception {
        Order order = new Order();
        order.setId(101L);
        order.setTotalPrice(new BigDecimal("25.00"));
        order.setStatus("PENDING");
        order.setPaymentMethod("GCASH");
        order.setPaymentStatus("PENDING_VERIFICATION");
        order.setGcashReferenceNumber("1234567890123");
        order.setOrderItems(List.of());
        when(orderService.createOrder(eq("buyer@example.com"), any(CreateOrderRequest.class)))
                .thenReturn(OrderResponse.from(order));

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName": "Buyer",
                                  "contactNumber": "09123456789",
                                  "deliveryAddress": "Test address",
                                  "crateIds": [1],
                                  "paymentMethod": "GCASH",
                                  "gcashReferenceNumber": "1234567890123",
                                  "paymentStatus": "PAID"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.gcashReferenceNumber").value("1234567890123"));

        ArgumentCaptor<CreateOrderRequest> requestCaptor =
                ArgumentCaptor.forClass(CreateOrderRequest.class);
        verify(orderService).createOrder(eq("buyer@example.com"), requestCaptor.capture());
        assertEquals("1234567890123", requestCaptor.getValue().getGcashReferenceNumber());
    }

    @Test
    void customerDashboardUsesAuthenticatedIdentityAndIsCustomerOnly() throws Exception {
        when(orderService.getCustomerDashboard("buyer@example.com"))
                .thenReturn(new CustomerDashboardResponse(
                        2L, new BigDecimal("32.50"), 0L, 1L, List.of()));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/customer/dashboard")
                        .header("Authorization", bearerToken("buyer@example.com", "CUSTOMER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeOrders").value(2))
                .andExpect(jsonPath("$.volumeThisMonthKg").value(32.50))
                .andExpect(jsonPath("$.arrivingToday").value(0))
                .andExpect(jsonPath("$.awaitingPayment").value(1))
                .andExpect(jsonPath("$.recentOrders").isArray());

        verify(orderService).getCustomerDashboard("buyer@example.com");

        mockMvc.perform(MockMvcRequestBuilders.get("/api/customer/dashboard")
                        .header("Authorization", bearerToken("admin@example.com", "ADMIN")))
                .andExpect(status().isForbidden());
        verify(orderService, never()).getCustomerDashboard("admin@example.com");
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
}
