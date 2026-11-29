package com.lakatango.backend.controller;

import com.lakatango.backend.dto.CreateOrderRequest;
import com.lakatango.backend.dto.CustomerDashboardResponse;
import com.lakatango.backend.dto.OrderResponse;
import com.lakatango.backend.service.OrderService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/orders")
    public ResponseEntity<OrderResponse> createOrder(
            Authentication authentication, @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                orderService.createOrder(authentication.getName(), request));
    }

    @GetMapping("/orders/my")
    public List<OrderResponse> getMyOrders(Authentication authentication) {
        return orderService.getMyOrders(authentication.getName());
    }

    @GetMapping("/customer/dashboard")
    @PreAuthorize("hasRole('CUSTOMER')")
    public CustomerDashboardResponse getCustomerDashboard(Authentication authentication) {
        return orderService.getCustomerDashboard(authentication.getName());
    }

    @GetMapping("/orders/{orderId}")
    public OrderResponse getMyOrder(Authentication authentication, @PathVariable Long orderId) {
        return orderService.getMyOrder(authentication.getName(), orderId);
    }

    @GetMapping("/admin/orders")
    @PreAuthorize("hasRole('ADMIN')")
    public List<OrderResponse> getAllOrders(@RequestParam(required = false) String status) {
        return orderService.getAllOrders(status);
    }

    @GetMapping("/admin/orders/{orderId}")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse getAdminOrder(@PathVariable Long orderId) {
        return orderService.getAdminOrder(orderId);
    }

    @PatchMapping("/admin/orders/{orderId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse approveOrder(@PathVariable Long orderId) {
        return orderService.approveOrder(orderId);
    }

    @PatchMapping("/admin/orders/{orderId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse rejectOrder(@PathVariable Long orderId) {
        return orderService.rejectOrder(orderId);
    }

    @PatchMapping("/admin/orders/{orderId}/complete")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse completeOrder(@PathVariable Long orderId) {
        return orderService.completeOrder(orderId);
    }

    @PatchMapping("/admin/orders/{orderId}/payment/paid")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse markOrderPaid(@PathVariable Long orderId) {
        return orderService.markOrderPaid(orderId);
    }
}
