package com.lakatango.backend.dto;

import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.OrderItem;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public class OrderResponse {
    private Long id;
    private String customerName;
    private String contactNumber;
    private String deliveryAddress;
    private BigDecimal totalPrice;
    private String status;
    private String paymentMethod;
    private String paymentStatus;
    private String gcashReferenceNumber;
    private OffsetDateTime orderDate;
    private LocalDate expectedDeliveryDate;
    private String deliveryStatus;
    private String deliveryNotes;
    private OffsetDateTime deliveredAt;
    private List<OrderItemResponse> items;

    public static OrderResponse from(Order order) {
        OrderResponse response = new OrderResponse();
        response.id = order.getId();
        response.customerName = order.getCustomerName();
        response.contactNumber = order.getContactNumber();
        response.deliveryAddress = order.getDeliveryAddress();
        response.totalPrice = order.getTotalPrice();
        response.status = order.getStatus();
        response.paymentMethod = order.getPaymentMethod();
        response.paymentStatus = order.getPaymentStatus();
        response.gcashReferenceNumber = order.getGcashReferenceNumber();
        response.orderDate = order.getOrderDate();
        response.expectedDeliveryDate = order.getExpectedDeliveryDate();
        response.deliveryStatus = order.getDeliveryStatus();
        response.deliveryNotes = order.getDeliveryNotes();
        response.deliveredAt = order.getDeliveredAt();
        response.items = order.getOrderItems().stream().map(OrderItemResponse::from).toList();
        return response;
    }

    public Long getId() { return id; }
    public String getCustomerName() { return customerName; }
    public String getContactNumber() { return contactNumber; }
    public String getDeliveryAddress() { return deliveryAddress; }
    public BigDecimal getTotalPrice() { return totalPrice; }
    public String getStatus() { return status; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getPaymentStatus() { return paymentStatus; }
    public String getGcashReferenceNumber() { return gcashReferenceNumber; }
    public OffsetDateTime getOrderDate() { return orderDate; }
    public LocalDate getExpectedDeliveryDate() { return expectedDeliveryDate; }
    public String getDeliveryStatus() { return deliveryStatus; }
    public String getDeliveryNotes() { return deliveryNotes; }
    public OffsetDateTime getDeliveredAt() { return deliveredAt; }
    public List<OrderItemResponse> getItems() { return items; }

    public static class OrderItemResponse {
        private Long id;
        private Long productId;
        private String productName;
        private Long crateId;
        private BigDecimal crateWeightKg;
        private Integer quantity;
        private BigDecimal unitPrice;
        private BigDecimal subtotal;

        public static OrderItemResponse from(OrderItem item) {
            OrderItemResponse response = new OrderItemResponse();
            response.id = item.getId();
            response.productId = item.getProduct().getId();
            response.productName = item.getProduct().getName();
            response.quantity = item.getQuantity();
            response.unitPrice = item.getUnitPrice();
            response.subtotal = item.getSubtotal();
            response.crateId = item.getCrate() == null ? null : item.getCrate().getId();
            response.crateWeightKg = item.getCrateWeightKg();
            return response;
        }

        public Long getId() { return id; }
        public Long getProductId() { return productId; }
        public String getProductName() { return productName; }
        public Long getCrateId() { return crateId; }
        public BigDecimal getCrateWeightKg() { return crateWeightKg; }
        public Integer getQuantity() { return quantity; }
        public BigDecimal getUnitPrice() { return unitPrice; }
        public BigDecimal getSubtotal() { return subtotal; }
    }
}
