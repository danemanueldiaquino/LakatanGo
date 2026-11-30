package com.lakatango.backend.service;

import com.lakatango.backend.dto.CreateOrderRequest;
import com.lakatango.backend.dto.CustomerDashboardResponse;
import com.lakatango.backend.dto.DeliveryDateRequest;
import com.lakatango.backend.dto.DeliveryNotesRequest;
import com.lakatango.backend.dto.DeliveryScheduleRequest;
import com.lakatango.backend.dto.DeliveryStatusRequest;
import com.lakatango.backend.dto.OrderResponse;
import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.OrderItem;
import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.repository.OrderRepository;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import com.lakatango.backend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final ProductCrateRepository crateRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CustomerNotificationService notificationService;

    public OrderService(OrderRepository orderRepository, ProductCrateRepository crateRepository,
            ProductRepository productRepository, UserRepository userRepository,
            CustomerNotificationService notificationService) {
        this.orderRepository = orderRepository;
        this.crateRepository = crateRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public OrderResponse createOrder(String authenticatedEmail, CreateOrderRequest request) {
        if (request == null) throw new IllegalArgumentException("Order information is required.");
        if (request.getCustomerName() == null || request.getCustomerName().isBlank())
            throw new IllegalArgumentException("Customer name is required.");
        if (request.getContactNumber() == null || request.getContactNumber().isBlank())
            throw new IllegalArgumentException("Contact number is required.");
        if (request.getDeliveryAddress() == null || request.getDeliveryAddress().isBlank())
            throw new IllegalArgumentException("Delivery address is required.");
        String paymentMethod = normalizePaymentMethod(request.getPaymentMethod());
        String gcashReferenceNumber = normalizeGcashReferenceNumber(
                paymentMethod, request.getGcashReferenceNumber());
        if (request.getCrateIds() == null || request.getCrateIds().isEmpty())
            throw new IllegalArgumentException("At least one crate must be selected.");

        Set<Long> uniqueIds = new HashSet<>();
        List<Long> sortedIds = new ArrayList<>();
        for (Long crateId : request.getCrateIds()) {
            if (crateId == null || crateId <= 0)
                throw new IllegalArgumentException("Selected crate IDs must be valid.");
            if (!uniqueIds.add(crateId))
                throw new IllegalArgumentException("Duplicate crate IDs are not allowed.");
            sortedIds.add(crateId);
        }
        sortedIds.sort(Long::compareTo);

        User user = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user was not found."));

        Map<Long, ProductCrate> cratesById = new HashMap<>();
        for (Long crateId : sortedIds) {
            ProductCrate crate = crateRepository.findByIdForUpdate(crateId)
                    .orElseThrow(() -> new EntityNotFoundException("Product crate with ID " + crateId + " was not found."));
            if (crate.getStatus() != ProductCrate.Status.AVAILABLE)
                throw new IllegalArgumentException("Crate " + crateId + " is not available.");
            if (crate.getProduct() == null || crate.getProduct().getId() == null)
                throw new IllegalArgumentException("Crate does not belong to a valid product.");
            cratesById.put(crateId, crate);
        }

        List<Long> sortedProductIds = sortedIds.stream()
                .map(cratesById::get)
                .map(crate -> crate.getProduct().getId())
                .distinct()
                .sorted()
                .toList();
        Map<Long, Product> productsById = new HashMap<>();
        for (Long productId : sortedProductIds) {
            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new EntityNotFoundException("Product was not found."));
            if (Boolean.FALSE.equals(product.getIsAvailable()))
                throw new IllegalArgumentException("Product " + product.getName() + " is unavailable.");
            productsById.put(productId, product);
        }

        Map<Long, Integer> quantityByProduct = new HashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        Order order = new Order();
        order.setUser(user);
        order.setCustomerName(request.getCustomerName().strip());
        order.setContactNumber(request.getContactNumber().strip());
        order.setDeliveryAddress(request.getDeliveryAddress().strip());
        order.setStatus("PENDING");
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus("GCASH".equals(paymentMethod)
                ? "PENDING_VERIFICATION"
                : "UNPAID");
        order.setGcashReferenceNumber(gcashReferenceNumber);

        for (Long crateId : sortedIds) {
            ProductCrate crate = cratesById.get(crateId);
            Product lockedProduct = productsById.get(crate.getProduct().getId());
            if (!lockedProduct.getId().equals(crate.getProduct().getId()))
                throw new IllegalArgumentException("Crate does not belong to the expected product.");

            int selectedCount = quantityByProduct.merge(lockedProduct.getId(), 1, Integer::sum);
            long available = crateRepository.countByProduct_IdAndStatus(
                    lockedProduct.getId(), ProductCrate.Status.AVAILABLE);
            if (available < selectedCount)
                throw new IllegalArgumentException("Insufficient available inventory.");

            BigDecimal historicalPrice = lockedProduct.getPrice();
            if (historicalPrice == null || historicalPrice.compareTo(BigDecimal.ZERO) <= 0)
                throw new IllegalArgumentException("Product price is invalid.");
            BigDecimal weight = crate.getWeightKg();
            if (weight == null || weight.compareTo(BigDecimal.ZERO) <= 0)
                throw new IllegalArgumentException("Crate weight is invalid.");
            BigDecimal subtotal = weight.multiply(historicalPrice).setScale(2, RoundingMode.HALF_UP);

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(lockedProduct);
            item.setCrate(crate);
            item.setCrateWeightKg(weight);
            item.setQuantity(1);
            item.setUnitPrice(historicalPrice);
            item.setSubtotal(subtotal);
            order.getOrderItems().add(item);
            total = total.add(subtotal);
        }

        for (Map.Entry<Long, Integer> entry : quantityByProduct.entrySet()) {
            Product product = productsById.get(entry.getKey());
            int minimum = product.getMinimumOrderQuantity() == null ? 1 : product.getMinimumOrderQuantity();
            if (entry.getValue() < minimum)
                throw new IllegalArgumentException("Minimum order quantity for " + product.getName()
                        + " is " + minimum + " crate(s).");
        }

        order.setTotalPrice(total.setScale(2, RoundingMode.HALF_UP));
        Order saved = orderRepository.save(order);
        for (OrderItem item : saved.getOrderItems()) {
            item.getCrate().setStatus(ProductCrate.Status.RESERVED);
            crateRepository.save(item.getCrate());
        }
        for (Long productId : sortedProductIds) {
            synchronizeProduct(productsById.get(productId));
        }
        notificationService.orderSubmitted(saved);
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user was not found."));
        return orderRepository.findByUser_IdOrderByOrderDateDesc(user.getId()).stream()
                .map(OrderResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CustomerDashboardResponse getCustomerDashboard(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user was not found."));
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1);
        OffsetDateTime start = monthStart.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime end = monthStart.plusMonths(1).atStartOfDay().atOffset(ZoneOffset.UTC);

        return new CustomerDashboardResponse(
                orderRepository.countCustomerActiveOrders(user.getId()),
                orderRepository.sumCustomerCrateWeightForPeriod(user.getId(), start, end),
                orderRepository.countCustomerArrivingToday(user.getId(), today),
                orderRepository.countCustomerAwaitingPayment(user.getId()),
                orderRepository.findTop5ByUser_IdOrderByOrderDateDesc(user.getId()).stream()
                        .map(OrderResponse::from)
                        .toList());
    }

    @Transactional(readOnly = true)
    public OrderResponse getMyOrder(String email, Long orderId) {
        if (orderId == null || orderId <= 0)
            throw new IllegalArgumentException("Order ID must be greater than zero.");
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user was not found."));
        Order order = orderRepository.findById(orderId)
                .filter(candidate -> candidate.getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new EntityNotFoundException("Order was not found."));
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders(String status) {
        List<Order> orders;
        if (status == null || status.isBlank()) {
            orders = orderRepository.findAllByOrderByOrderDateDesc();
        } else {
            String normalized = status.strip().toUpperCase();
            if (!List.of("PENDING", "APPROVED", "REJECTED", "COMPLETED").contains(normalized))
                throw new IllegalArgumentException("Invalid order status.");
            orders = orderRepository.findByStatus(normalized);
        }
        return orders.stream().map(OrderResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAdminDeliveries() {
        return orderRepository.findByStatusOrderByOrderDateDesc("APPROVED").stream()
                .map(OrderResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getAdminOrder(Long orderId) {
        if (orderId == null || orderId <= 0)
            throw new IllegalArgumentException("Order ID must be greater than zero.");
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order was not found."));
        return OrderResponse.from(order);
    }

    @Transactional
    public OrderResponse approveOrder(Long orderId) {
        Order order = findOrder(orderId);
        if (!"PENDING".equals(order.getStatus()))
            throw new IllegalArgumentException("Only PENDING orders can be approved.");
        order.setStatus("APPROVED");
        Order saved = orderRepository.save(order);
        notificationService.orderStatusChanged(saved, "APPROVED");
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse rejectOrder(Long orderId) {
        Order order = findOrder(orderId);
        if (!List.of("PENDING", "APPROVED").contains(order.getStatus()))
            throw new IllegalArgumentException("Only PENDING or APPROVED orders can be rejected.");
        if (order.getDeliveryStatus() != null)
            throw new IllegalArgumentException(
                    "An order with a scheduled delivery cannot be rejected.");
        Set<Long> productIds = new HashSet<>();
        List<Long> crateIds = new ArrayList<>();
        for (OrderItem item : order.getOrderItems()) {
            if (item.getCrate() != null) crateIds.add(item.getCrate().getId());
            productIds.add(item.getProduct().getId());
        }
        crateIds = crateIds.stream().distinct().sorted().toList();
        Map<Long, ProductCrate> lockedCrates = new HashMap<>();
        for (Long crateId : crateIds) {
            ProductCrate lockedCrate = crateRepository.findByIdForUpdate(crateId)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Product crate with ID " + crateId + " was not found."));
            lockedCrates.put(crateId, lockedCrate);
        }
        for (OrderItem item : order.getOrderItems()) {
            if (item.getCrate() == null) continue;
            ProductCrate lockedCrate = lockedCrates.get(item.getCrate().getId());
            if (lockedCrate != null
                    && lockedCrate.getStatus() == ProductCrate.Status.RESERVED) {
                lockedCrate.setStatus(ProductCrate.Status.AVAILABLE);
                item.setCrate(lockedCrate);
                crateRepository.save(lockedCrate);
            }
        }
        synchronizeStocks(productIds);
        order.setStatus("REJECTED");
        Order saved = orderRepository.save(order);
        notificationService.orderStatusChanged(saved, "REJECTED");
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse completeOrder(Long orderId) {
        Order order = findOrder(orderId);
        if (!"APPROVED".equals(order.getStatus()))
            throw new IllegalArgumentException("Only APPROVED orders can be completed.");
        if (order.getDeliveryStatus() != null
                && !"DELIVERED".equals(order.getDeliveryStatus())) {
            throw new IllegalArgumentException(
                    "A scheduled delivery must be marked DELIVERED before completing the order.");
        }
        return completeApprovedOrder(order);
    }

    @Transactional
    public OrderResponse scheduleDelivery(Long orderId, DeliveryScheduleRequest request) {
        if (request == null || request.expectedDeliveryDate() == null)
            throw new IllegalArgumentException("An expected delivery date is required.");
        Order order = findOrder(orderId);
        ensureApprovedOrder(order);
        if (order.getDeliveryStatus() != null)
            throw new IllegalArgumentException("This order already has a scheduled delivery.");
        order.setExpectedDeliveryDate(request.expectedDeliveryDate());
        order.setDeliveryNotes(normalizeDeliveryNotes(request.deliveryNotes()));
        order.setDeliveryStatus("SCHEDULED");
        order.setDeliveredAt(null);
        Order saved = orderRepository.save(order);
        notificationService.deliveryScheduled(saved);
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse updateDeliveryDate(Long orderId, DeliveryDateRequest request) {
        if (request == null || request.expectedDeliveryDate() == null)
            throw new IllegalArgumentException("An expected delivery date is required.");
        Order order = findOrder(orderId);
        ensureScheduledDelivery(order);
        if ("DELIVERED".equals(order.getDeliveryStatus()))
            throw new IllegalArgumentException("A delivered order's date cannot be changed.");
        boolean dateChanged = !request.expectedDeliveryDate().equals(order.getExpectedDeliveryDate());
        order.setExpectedDeliveryDate(request.expectedDeliveryDate());
        Order saved = orderRepository.save(order);
        if (dateChanged) notificationService.deliveryDateChanged(saved);
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse updateDeliveryNotes(Long orderId, DeliveryNotesRequest request) {
        if (request == null)
            throw new IllegalArgumentException("Delivery notes are required.");
        Order order = findOrder(orderId);
        ensureScheduledDelivery(order);
        if ("DELIVERED".equals(order.getDeliveryStatus()))
            throw new IllegalArgumentException("Notes for a delivered order cannot be changed.");
        order.setDeliveryNotes(normalizeDeliveryNotes(request.deliveryNotes()));
        return OrderResponse.from(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse updateDeliveryStatus(Long orderId, DeliveryStatusRequest request) {
        if (request == null || request.deliveryStatus() == null)
            throw new IllegalArgumentException("A delivery status is required.");
        Order order = findOrder(orderId);
        ensureApprovedOrder(order);
        String currentStatus = order.getDeliveryStatus();
        if (currentStatus == null)
            throw new IllegalArgumentException("Schedule the delivery before updating its status.");
        String nextStatus = nextDeliveryStatus(currentStatus);
        if (nextStatus == null || !nextStatus.equals(normalizeDeliveryStatus(request.deliveryStatus()))) {
            throw new IllegalArgumentException("Invalid delivery status transition.");
        }
        order.setDeliveryStatus(nextStatus);
        if ("DELIVERED".equals(nextStatus)) {
            order.setDeliveredAt(OffsetDateTime.now(ZoneOffset.UTC));
            OrderResponse completed = completeApprovedOrder(order);
            notificationService.deliveryStatusChanged(order, nextStatus);
            return completed;
        }
        Order saved = orderRepository.save(order);
        notificationService.deliveryStatusChanged(saved, nextStatus);
        return OrderResponse.from(saved);
    }

    private OrderResponse completeApprovedOrder(Order order) {
        Set<Long> productIds = new HashSet<>();
        List<Long> crateIds = new ArrayList<>();
        for (OrderItem item : order.getOrderItems()) {
            if (item.getCrate() != null) crateIds.add(item.getCrate().getId());
            productIds.add(item.getProduct().getId());
        }
        crateIds = crateIds.stream().distinct().sorted().toList();
        Map<Long, ProductCrate> lockedCrates = new HashMap<>();
        for (Long crateId : crateIds) {
            ProductCrate lockedCrate = crateRepository.findByIdForUpdate(crateId)
                    .orElseThrow(() -> new EntityNotFoundException(
                            "Product crate with ID " + crateId + " was not found."));
            lockedCrates.put(crateId, lockedCrate);
        }
        for (OrderItem item : order.getOrderItems()) {
            if (item.getCrate() == null) continue;
            ProductCrate lockedCrate = lockedCrates.get(item.getCrate().getId());
            if (lockedCrate != null
                    && lockedCrate.getStatus() == ProductCrate.Status.RESERVED) {
                lockedCrate.setStatus(ProductCrate.Status.SOLD);
                item.setCrate(lockedCrate);
                crateRepository.save(lockedCrate);
            }
        }
        synchronizeStocks(productIds);
        order.setStatus("COMPLETED");
        return OrderResponse.from(orderRepository.save(order));
    }

    private void ensureApprovedOrder(Order order) {
        if (!"APPROVED".equals(order.getStatus()))
            throw new IllegalArgumentException("Only APPROVED orders can have a delivery scheduled.");
    }

    private void ensureScheduledDelivery(Order order) {
        ensureApprovedOrder(order);
        if (order.getDeliveryStatus() == null)
            throw new IllegalArgumentException("Schedule the delivery before updating it.");
    }

    private String normalizeDeliveryNotes(String notes) {
        return notes == null || notes.isBlank() ? null : notes.strip();
    }

    private String normalizeDeliveryStatus(String status) {
        String normalized = status.strip().toUpperCase(Locale.ROOT);
        if (!List.of("SCHEDULED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED")
                .contains(normalized)) {
            throw new IllegalArgumentException("Invalid delivery status.");
        }
        return normalized;
    }

    private String nextDeliveryStatus(String status) {
        return switch (status) {
            case "SCHEDULED" -> "PREPARING";
            case "PREPARING" -> "OUT_FOR_DELIVERY";
            case "OUT_FOR_DELIVERY" -> "DELIVERED";
            default -> null;
        };
    }

    @Transactional
    public OrderResponse markOrderPaid(Long orderId) {
        Order order = findOrder(orderId);
        if ("PAID".equals(order.getPaymentStatus()))
            throw new IllegalArgumentException("Order payment is already marked as PAID.");
        order.setPaymentStatus("PAID");
        Order saved = orderRepository.save(order);
        notificationService.paymentMarkedPaid(saved);
        return OrderResponse.from(saved);
    }

    private String normalizePaymentMethod(String paymentMethod) {
        if (paymentMethod == null)
            throw new IllegalArgumentException("Payment method must be GCASH or COD.");
        String normalized = paymentMethod.strip().toUpperCase(Locale.ROOT);
        if (!List.of("GCASH", "COD").contains(normalized))
            throw new IllegalArgumentException("Payment method must be GCASH or COD.");
        return normalized;
    }

    private String normalizeGcashReferenceNumber(String paymentMethod, String referenceNumber) {
        if ("GCASH".equals(paymentMethod)) {
            if (referenceNumber == null || referenceNumber.isBlank())
                throw new IllegalArgumentException("GCash transaction reference number is required.");
            String normalized = referenceNumber.strip();
            if (normalized.length() > 100)
                throw new IllegalArgumentException("GCash transaction reference number must be 100 characters or fewer.");
            return normalized;
        }

        if (referenceNumber != null && !referenceNumber.isBlank())
            throw new IllegalArgumentException("GCash transaction reference number is only allowed for GCash orders.");
        return null;
    }

    private Order findOrder(Long orderId) {
        if (orderId == null || orderId <= 0)
            throw new IllegalArgumentException("Order ID must be greater than zero.");
        return orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new EntityNotFoundException("Order was not found."));
    }

    private void synchronizeStocks(Set<Long> productIds) {
        for (Long productId : productIds.stream().sorted().toList()) {
            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new EntityNotFoundException("Product was not found."));
            synchronizeProduct(product);
        }
    }

    private void synchronizeProduct(Product product) {
        long available = crateRepository.countByProduct_IdAndStatus(
                product.getId(), ProductCrate.Status.AVAILABLE);
        product.setStockQuantity(Math.toIntExact(available));
        productRepository.save(product);
    }
}
