package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.dto.CreateOrderRequest;
import com.lakatango.backend.dto.CustomerDashboardResponse;
import com.lakatango.backend.dto.DeliveryScheduleRequest;
import com.lakatango.backend.dto.DeliveryDateRequest;
import com.lakatango.backend.dto.DeliveryNotesRequest;
import com.lakatango.backend.dto.DeliveryStatusRequest;
import com.lakatango.backend.dto.OrderResponse;
import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.repository.OrderRepository;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import com.lakatango.backend.repository.UserRepository;
import com.lakatango.backend.service.CustomerNotificationService;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.Mockito;

class OrderServiceTest {
    private OrderRepository orderRepository;
    private ProductCrateRepository crateRepository;
    private ProductRepository productRepository;
    private UserRepository userRepository;
    private CustomerNotificationService notificationService;
    private OrderService service;

    @BeforeEach
    void setUp() {
        orderRepository = Mockito.mock(OrderRepository.class);
        crateRepository = Mockito.mock(ProductCrateRepository.class);
        productRepository = Mockito.mock(ProductRepository.class);
        userRepository = Mockito.mock(UserRepository.class);
        notificationService = Mockito.mock(CustomerNotificationService.class);
        service = new OrderService(
                orderRepository, crateRepository, productRepository, userRepository, notificationService);
    }

    @Test
    void createsOrderWithVariableCrateWeightsAndNoLogisticsFee() {
        User user = user();
        Product product = product(new BigDecimal("50.00"));
        ProductCrate first = crate(1L, product, "12.50");
        ProductCrate second = crate(2L, product, "20.00");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(first));
        when(crateRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(second));
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE))
                .thenReturn(2L, 2L, 0L);
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId(100L);
            for (int i = 0; i < order.getOrderItems().size(); i++) {
                order.getOrderItems().get(i).setId((long) i + 1);
            }
            return order;
        });
        CreateOrderRequest request = request(List.of(1L, 2L));
        OrderResponse order = service.createOrder("buyer@example.com", request);

        assertEquals("PENDING", order.getStatus());
        assertEquals("COD", order.getPaymentMethod());
        assertEquals("UNPAID", order.getPaymentStatus());
        assertNull(order.getGcashReferenceNumber());
        assertEquals(new BigDecimal("1625.00"), order.getTotalPrice());
        assertEquals(2, order.getItems().size());
        verify(notificationService).orderSubmitted(any(Order.class));
        assertEquals(new BigDecimal("1625.00"),
                order.getItems().stream().map(item -> item.getSubtotal())
                        .reduce(BigDecimal.ZERO, BigDecimal::add));
        assertEquals(0, product.getStockQuantity());
        InOrder lockOrder = inOrder(crateRepository, productRepository);
        lockOrder.verify(crateRepository).findByIdForUpdate(1L);
        lockOrder.verify(crateRepository).findByIdForUpdate(2L);
        lockOrder.verify(productRepository).findByIdForUpdate(10L);
    }

    @Test
    void createsGcashOrderAwaitingManualVerification() {
        User user = user();
        Product product = product(new BigDecimal("50.00"));
        ProductCrate crate = crate(1L, product, "12.50");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE))
                .thenReturn(1L, 0L);
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId(100L);
            return order;
        });

        CreateOrderRequest request = request(List.of(1L));
        request.setPaymentMethod("GCASH");
        request.setGcashReferenceNumber("  1234567890123  ");
        OrderResponse created = service.createOrder("buyer@example.com", request);

        assertEquals("GCASH", created.getPaymentMethod());
        assertEquals("PENDING_VERIFICATION", created.getPaymentStatus());
        assertEquals("1234567890123", created.getGcashReferenceNumber());
        assertEquals("PENDING", created.getStatus());
        assertEquals(ProductCrate.Status.RESERVED, crate.getStatus());
    }

    @Test
    void rejectsGcashOrdersWithMissingOrWhitespaceReferenceBeforeInventoryLookup() {
        for (String referenceNumber : List.of("", "   ", "\t\n")) {
            CreateOrderRequest request = request(List.of(1L));
            request.setPaymentMethod("GCASH");
            request.setGcashReferenceNumber(referenceNumber);

            assertThrows(IllegalArgumentException.class,
                    () -> service.createOrder("buyer@example.com", request));
        }

        CreateOrderRequest request = request(List.of(1L));
        request.setPaymentMethod("GCASH");
        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request));
        verify(crateRepository, org.mockito.Mockito.never()).findByIdForUpdate(any());
    }

    @Test
    void rejectsGcashReferenceOnCodOrderBeforeInventoryLookup() {
        CreateOrderRequest request = request(List.of(1L));
        request.setGcashReferenceNumber("1234567890123");

        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request));
        verify(crateRepository, org.mockito.Mockito.never()).findByIdForUpdate(any());
    }

    @Test
    void rejectsGcashReferenceLongerThanOneHundredCharacters() {
        CreateOrderRequest request = request(List.of(1L));
        request.setPaymentMethod("GCASH");
        request.setGcashReferenceNumber("1".repeat(101));

        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request));
        verify(crateRepository, org.mockito.Mockito.never()).findByIdForUpdate(any());
    }

    @Test
    void rejectsInvalidOrMissingPaymentMethodBeforeInventoryLookup() {
        for (String paymentMethod : List.of("BITCOIN", "")) {
            CreateOrderRequest request = request(List.of(1L));
            request.setPaymentMethod(paymentMethod);
            assertThrows(IllegalArgumentException.class,
                    () -> service.createOrder("buyer@example.com", request));
        }

        CreateOrderRequest request = request(List.of(1L));
        request.setPaymentMethod(null);
        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request));
        verify(crateRepository, org.mockito.Mockito.never()).findByIdForUpdate(any());
    }

    @Test
    void locksAllCratesBeforeProductsAndLocksProductsInIdOrder() {
        User user = user();
        Product product20 = product(new BigDecimal("20.00"));
        product20.setId(20L);
        Product product10 = product(new BigDecimal("10.00"));
        ProductCrate crate1 = crate(1L, product20, "10.00");
        ProductCrate crate2 = crate(2L, product10, "20.00");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate1));
        when(crateRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(crate2));
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product10));
        when(productRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(product20));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE))
                .thenReturn(1L, 0L);
        when(crateRepository.countByProduct_IdAndStatus(20L, ProductCrate.Status.AVAILABLE))
                .thenReturn(1L, 0L);
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId(101L);
            return order;
        });
        when(productRepository.findAll()).thenReturn(List.of(product10, product20));

        OrderResponse order = service.createOrder("buyer@example.com", request(List.of(2L, 1L)));

        assertEquals(2, order.getItems().size());
        InOrder lockOrder = inOrder(crateRepository, productRepository);
        lockOrder.verify(crateRepository).findByIdForUpdate(1L);
        lockOrder.verify(crateRepository).findByIdForUpdate(2L);
        lockOrder.verify(productRepository).findByIdForUpdate(10L);
        lockOrder.verify(productRepository).findByIdForUpdate(20L);
    }

    @Test
    void rejectsDuplicateCrateIdsBeforeInventoryLookup() {
        CreateOrderRequest request = request(List.of(1L, 1L));
        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request));
    }

    @Test
    void approvingPendingOrderCreatesCustomerNotificationAfterSaving() {
        Order pendingOrder = order();
        pendingOrder.setStatus("PENDING");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(pendingOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.approveOrder(100L);

        verify(notificationService).orderStatusChanged(pendingOrder, "APPROVED");
    }

    @Test
    void failedOrderTransitionDoesNotCreateNotification() {
        Order approvedOrder = order();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(approvedOrder));

        assertThrows(IllegalArgumentException.class, () -> service.approveOrder(100L));

        verify(notificationService, org.mockito.Mockito.never())
                .orderStatusChanged(any(Order.class), any());
    }

    @Test
    void rejectsUnavailableCrate() {
        User user = user();
        Product product = product(new BigDecimal("50.00"));
        ProductCrate crate = crate(1L, product, "12.50");
        crate.setStatus(ProductCrate.Status.SOLD);
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));

        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request(List.of(1L))));
    }

    @Test
    void approvalPreservesPaymentAndReservedCrate() {
        Order order = order();
        order.setStatus("PENDING");
        ProductCrate crate = order.getOrderItems().get(0).getCrate();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        OrderResponse approved = service.approveOrder(100L);

        assertEquals("APPROVED", approved.getStatus());
        assertEquals("COD", approved.getPaymentMethod());
        assertEquals("UNPAID", approved.getPaymentStatus());
        assertEquals(ProductCrate.Status.RESERVED, crate.getStatus());
        verify(crateRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void rejectReleasesReservedCratesAndSynchronizesStock() {
        Order order = order();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(crateRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order.getOrderItems().get(0).getCrate()));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE)).thenReturn(3L);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(order.getOrderItems().get(0).getProduct()));
        when(orderRepository.save(order)).thenReturn(order);

        OrderResponse rejected = service.rejectOrder(100L);

        assertEquals("REJECTED", rejected.getStatus());
        assertEquals(ProductCrate.Status.AVAILABLE,
                order.getOrderItems().get(0).getCrate().getStatus());
        verify(productRepository).save(order.getOrderItems().get(0).getProduct());
    }

    @Test
    void cannotRejectAnOrderAfterItsDeliveryHasBeenScheduled() {
        Order order = order();
        order.setExpectedDeliveryDate(LocalDate.of(2026, 12, 4));
        order.setDeliveryStatus("SCHEDULED");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));

        assertThrows(IllegalArgumentException.class, () -> service.rejectOrder(100L));
        verify(crateRepository, org.mockito.Mockito.never()).save(any());
        verify(orderRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void completeMarksReservedCratesSoldAndPreservesHistoricalValues() {
        Order order = order();
        order.setStatus("APPROVED");
        ProductCrate crate = order.getOrderItems().get(0).getCrate();
        BigDecimal originalWeight = order.getOrderItems().get(0).getCrateWeightKg();
        BigDecimal originalPrice = order.getOrderItems().get(0).getUnitPrice();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE)).thenReturn(0L);
        when(productRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(order.getOrderItems().get(0).getProduct()));
        when(orderRepository.save(order)).thenReturn(order);

        OrderResponse completed = service.completeOrder(100L);

        assertEquals("COMPLETED", completed.getStatus());
        assertEquals(ProductCrate.Status.SOLD, crate.getStatus());
        assertEquals(originalWeight, order.getOrderItems().get(0).getCrateWeightKg());
        assertEquals(originalPrice, order.getOrderItems().get(0).getUnitPrice());
        assertEquals(new BigDecimal("625.00"),
                order.getOrderItems().get(0).getSubtotal());
    }

    @Test
    void schedulesOnlyApprovedOrdersAndSavesDeliveryDetailsWithoutChangingPayment() {
        Order order = order();
        order.setPaymentMethod("GCASH");
        order.setPaymentStatus("PENDING_VERIFICATION");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        OrderResponse scheduled = service.scheduleDelivery(
                100L, new DeliveryScheduleRequest(LocalDate.of(2026, 12, 4), "Call on arrival."));

        assertEquals(LocalDate.of(2026, 12, 4), scheduled.getExpectedDeliveryDate());
        assertEquals("SCHEDULED", scheduled.getDeliveryStatus());
        assertEquals("Call on arrival.", scheduled.getDeliveryNotes());
        assertNull(scheduled.getDeliveredAt());
        assertEquals("APPROVED", scheduled.getStatus());
        assertEquals("PENDING_VERIFICATION", scheduled.getPaymentStatus());

        OrderResponse rescheduled = service.updateDeliveryDate(
                100L, new DeliveryDateRequest(LocalDate.of(2026, 12, 5)));
        service.updateDeliveryDate(100L, new DeliveryDateRequest(LocalDate.of(2026, 12, 5)));
        OrderResponse noted = service.updateDeliveryNotes(
                100L, new DeliveryNotesRequest("Use the side entrance."));
        assertEquals(LocalDate.of(2026, 12, 5), rescheduled.getExpectedDeliveryDate());
        assertEquals("Use the side entrance.", noted.getDeliveryNotes());
        assertEquals("PENDING_VERIFICATION", noted.getPaymentStatus());
        verify(notificationService).deliveryScheduled(order);
        verify(notificationService).deliveryDateChanged(order);
    }

    @Test
    void cannotSchedulePendingOrRejectedOrders() {
        Order order = order();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));

        order.setStatus("PENDING");
        assertThrows(IllegalArgumentException.class, () -> service.scheduleDelivery(
                100L, new DeliveryScheduleRequest(LocalDate.now(), null)));
        order.setStatus("REJECTED");
        assertThrows(IllegalArgumentException.class, () -> service.scheduleDelivery(
                100L, new DeliveryScheduleRequest(LocalDate.now(), null)));
        verify(orderRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void deliveryMustProgressInOrderAndCompletionMarksCratesSoldWithoutChangingPayment() {
        Order order = order();
        order.setPaymentMethod("GCASH");
        order.setPaymentStatus("PENDING_VERIFICATION");
        order.setExpectedDeliveryDate(LocalDate.of(2026, 12, 4));
        order.setDeliveryStatus("SCHEDULED");
        ProductCrate crate = order.getOrderItems().get(0).getCrate();
        Product product = order.getOrderItems().get(0).getProduct();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE))
                .thenReturn(0L);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(orderRepository.save(order)).thenReturn(order);

        assertThrows(IllegalArgumentException.class, () -> service.updateDeliveryStatus(
                100L, new DeliveryStatusRequest("OUT_FOR_DELIVERY")));

        service.updateDeliveryStatus(100L, new DeliveryStatusRequest("PREPARING"));
        service.updateDeliveryStatus(100L, new DeliveryStatusRequest("OUT_FOR_DELIVERY"));
        OrderResponse delivered = service.updateDeliveryStatus(
                100L, new DeliveryStatusRequest("DELIVERED"));

        assertEquals("DELIVERED", delivered.getDeliveryStatus());
        org.junit.jupiter.api.Assertions.assertNotNull(delivered.getDeliveredAt());
        assertEquals("COMPLETED", delivered.getStatus());
        assertEquals("PENDING_VERIFICATION", delivered.getPaymentStatus());
        assertEquals(ProductCrate.Status.SOLD, crate.getStatus());
        assertEquals(0, product.getStockQuantity());
        verify(notificationService).deliveryStatusChanged(order, "PREPARING");
        verify(notificationService).deliveryStatusChanged(order, "OUT_FOR_DELIVERY");
        verify(notificationService).deliveryStatusChanged(order, "DELIVERED");
        assertThrows(IllegalArgumentException.class, () -> service.updateDeliveryStatus(
                100L, new DeliveryStatusRequest("PREPARING")));
    }

    @Test
    void markingGcashAndCodPaymentsPaidCreatesNotificationsOnlyOnce() {
        Order codOrder = order();
        Order gcashOrder = order();
        gcashOrder.setId(101L);
        gcashOrder.setPaymentMethod("GCASH");
        gcashOrder.setPaymentStatus("PENDING_VERIFICATION");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(codOrder));
        when(orderRepository.findByIdForUpdate(101L)).thenReturn(Optional.of(gcashOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.markOrderPaid(100L);
        service.markOrderPaid(101L);

        assertThrows(IllegalArgumentException.class, () -> service.markOrderPaid(100L));
        assertThrows(IllegalArgumentException.class, () -> service.markOrderPaid(101L));
        verify(notificationService).paymentMarkedPaid(codOrder);
        verify(notificationService).paymentMarkedPaid(gcashOrder);
    }

    @Test
    void rejectsCrateWithNonPositiveHistoricalWeight() {
        User user = user();
        Product product = product(new BigDecimal("50.00"));
        ProductCrate crate = crate(1L, product, "0.00");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE)).thenReturn(1L);

        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request(List.of(1L))));
    }

    @Test
    void rejectedCrateCanBeReservedByAnotherOrder() {
        Order rejectedOrder = order();
        rejectedOrder.setStatus("APPROVED");
        ProductCrate crate = rejectedOrder.getOrderItems().get(0).getCrate();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(rejectedOrder));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(crateRepository.countByProduct_IdAndStatus(10L, ProductCrate.Status.AVAILABLE)).thenReturn(1L);
        when(productRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(rejectedOrder.getOrderItems().get(0).getProduct()));
        when(orderRepository.save(rejectedOrder)).thenReturn(rejectedOrder);

        OrderResponse rejected = service.rejectOrder(100L);

        assertEquals("REJECTED", rejected.getStatus());
        assertEquals(ProductCrate.Status.AVAILABLE, crate.getStatus());
    }

    @Test
    void rejectsCrateWhoseCrateProductDoesNotMatchLockedProduct() {
        User user = user();
        Product crateProduct = product(new BigDecimal("50.00"));
        crateProduct.setId(11L);
        Product lockedProduct = product(new BigDecimal("50.00"));
        lockedProduct.setId(10L);
        ProductCrate crate = crate(1L, crateProduct, "12.50");
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(user));
        when(crateRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(crate));
        when(productRepository.findByIdForUpdate(11L)).thenReturn(Optional.of(lockedProduct));

        assertThrows(IllegalArgumentException.class,
                () -> service.createOrder("buyer@example.com", request(List.of(1L))));
    }

    @Test
    void completionRequiresApprovedStatus() {
        Order order = order();
        order.setStatus("PENDING");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        assertThrows(IllegalArgumentException.class, () -> service.completeOrder(100L));
    }

    @Test
    void markingPaymentPaidPreservesOrderAndCrateStatuses() {
        Order order = order();
        ProductCrate crate = order.getOrderItems().get(0).getCrate();
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        OrderResponse paid = service.markOrderPaid(100L);

        assertEquals("PAID", paid.getPaymentStatus());
        assertEquals("APPROVED", paid.getStatus());
        assertEquals(ProductCrate.Status.RESERVED, crate.getStatus());
        verify(crateRepository, org.mockito.Mockito.never()).save(any());
        verify(productRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void refusesToMarkAlreadyPaidOrderPaidAgain() {
        Order order = order();
        order.setPaymentStatus("PAID");
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));

        assertThrows(IllegalArgumentException.class, () -> service.markOrderPaid(100L));
        verify(orderRepository, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void adminOrderListReturnsOrderAndItemDetails() {
        Order order = order();
        order.setCustomerName("Buyer");
        order.setContactNumber("09123456789");
        order.setDeliveryAddress("Test address");
        order.setOrderDate(OffsetDateTime.parse("2026-11-28T10:15:30+08:00"));
        order.getOrderItems().get(0).setId(7L);
        when(orderRepository.findAllByOrderByOrderDateDesc()).thenReturn(List.of(order));

        List<OrderResponse> orders = service.getAllOrders(null);

        assertEquals(1, orders.size());
        OrderResponse response = orders.get(0);
        assertEquals(100L, response.getId());
        assertEquals("Buyer", response.getCustomerName());
        assertEquals("09123456789", response.getContactNumber());
        assertEquals("Test address", response.getDeliveryAddress());
        assertEquals("APPROVED", response.getStatus());
        assertEquals(order.getOrderDate(), response.getOrderDate());
        assertEquals(new BigDecimal("625.00"), response.getTotalPrice());
        assertEquals(1, response.getItems().size());
        OrderResponse.OrderItemResponse item = response.getItems().get(0);
        assertEquals(7L, item.getId());
        assertEquals(10L, item.getProductId());
        assertEquals("Lakatan", item.getProductName());
        assertEquals(1L, item.getCrateId());
        assertEquals(new BigDecimal("12.50"), item.getCrateWeightKg());
        assertEquals(1, item.getQuantity());
        assertEquals(new BigDecimal("625.00"), item.getSubtotal());
    }

    @Test
    void myOrdersAreScopedAndLegacyPaymentFieldsRemainUnknown() {
        User authenticatedUser = user();
        Product product = product(new BigDecimal("50.00"));
        com.lakatango.backend.entity.OrderItem item =
                new com.lakatango.backend.entity.OrderItem();
        item.setProduct(product);
        item.setQuantity(1);
        item.setUnitPrice(new BigDecimal("50.00"));
        item.setSubtotal(new BigDecimal("500.00"));

        Order order = new Order();
        order.setId(102L);
        order.setUser(authenticatedUser);
        order.setStatus("PENDING");
        order.setTotalPrice(new BigDecimal("500.00"));
        order.getOrderItems().add(item);
        item.setOrder(order);

        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(authenticatedUser));
        when(orderRepository.findByUser_IdOrderByOrderDateDesc(authenticatedUser.getId()))
                .thenReturn(List.of(order));

        List<OrderResponse> orders = service.getMyOrders("buyer@example.com");

        assertEquals(1, orders.size());
        assertEquals(102L, orders.get(0).getId());
        assertNull(orders.get(0).getPaymentMethod());
        assertNull(orders.get(0).getPaymentStatus());
        assertNull(orders.get(0).getGcashReferenceNumber());
        assertNull(orders.get(0).getItems().get(0).getCrateId());
        assertNull(orders.get(0).getItems().get(0).getCrateWeightKg());
        verify(orderRepository).findByUser_IdOrderByOrderDateDesc(authenticatedUser.getId());
    }

    @Test
    void customerDashboardUsesAuthenticatedCustomerAndReturnsAggregateValuesAndRecentOrders() {
        User authenticatedUser = user();
        Order newest = new Order();
        newest.setId(103L);
        newest.setTotalPrice(new BigDecimal("500.00"));
        newest.setStatus("PENDING");
        Order older = new Order();
        older.setId(102L);
        older.setTotalPrice(new BigDecimal("300.00"));
        older.setStatus("COMPLETED");
        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(authenticatedUser));
        when(orderRepository.countCustomerActiveOrders(42L)).thenReturn(1L);
        when(orderRepository.sumCustomerCrateWeightForPeriod(
                org.mockito.ArgumentMatchers.eq(42L),
                any(OffsetDateTime.class),
                any(OffsetDateTime.class))).thenReturn(new BigDecimal("32.50"));
        when(orderRepository.countCustomerAwaitingPayment(42L)).thenReturn(2L);
        when(orderRepository.findTop5ByUser_IdOrderByOrderDateDesc(42L))
                .thenReturn(List.of(newest, older));

        CustomerDashboardResponse response = service.getCustomerDashboard("buyer@example.com");

        assertEquals(1L, response.activeOrders());
        assertEquals(new BigDecimal("32.50"), response.volumeThisMonthKg());
        assertEquals(0L, response.arrivingToday());
        assertEquals(2L, response.awaitingPayment());
        assertEquals(List.of(103L, 102L),
                response.recentOrders().stream().map(OrderResponse::getId).toList());
        verify(userRepository).findByEmail("buyer@example.com");
        verify(orderRepository).countCustomerActiveOrders(42L);
        verify(orderRepository).countCustomerAwaitingPayment(42L);
        verify(orderRepository).findTop5ByUser_IdOrderByOrderDateDesc(42L);

        LocalDate monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1);
        org.mockito.ArgumentCaptor<OffsetDateTime> startCaptor =
                org.mockito.ArgumentCaptor.forClass(OffsetDateTime.class);
        org.mockito.ArgumentCaptor<OffsetDateTime> endCaptor =
                org.mockito.ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(orderRepository).sumCustomerCrateWeightForPeriod(
                org.mockito.ArgumentMatchers.eq(42L), startCaptor.capture(), endCaptor.capture());
        assertEquals(monthStart.atStartOfDay().atOffset(ZoneOffset.UTC), startCaptor.getValue());
        assertEquals(monthStart.plusMonths(1).atStartOfDay().atOffset(ZoneOffset.UTC), endCaptor.getValue());
    }

    @Test
    void customerDashboardReturnsZeroCountsAndEmptyOrdersForCustomerWithoutHistory() {
        User authenticatedUser = user();
        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(authenticatedUser));
        when(orderRepository.countCustomerActiveOrders(42L)).thenReturn(0L);
        when(orderRepository.sumCustomerCrateWeightForPeriod(
                org.mockito.ArgumentMatchers.eq(42L),
                any(OffsetDateTime.class),
                any(OffsetDateTime.class))).thenReturn(BigDecimal.ZERO);
        when(orderRepository.countCustomerAwaitingPayment(42L)).thenReturn(0L);
        when(orderRepository.findTop5ByUser_IdOrderByOrderDateDesc(42L)).thenReturn(List.of());

        CustomerDashboardResponse response = service.getCustomerDashboard("buyer@example.com");

        assertEquals(0L, response.activeOrders());
        assertEquals(BigDecimal.ZERO, response.volumeThisMonthKg());
        assertEquals(0L, response.arrivingToday());
        assertEquals(0L, response.awaitingPayment());
        assertEquals(List.of(), response.recentOrders());
    }

    @Test
    void customerCannotReadAnotherUsersOrder() {
        User authenticatedUser = user();
        User anotherUser = user();
        anotherUser.setId(43L);
        Order anotherUsersOrder = order();
        anotherUsersOrder.setUser(anotherUser);
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(Optional.of(authenticatedUser));
        when(orderRepository.findById(100L)).thenReturn(Optional.of(anotherUsersOrder));

        assertThrows(EntityNotFoundException.class,
                () -> service.getMyOrder("buyer@example.com", 100L));
    }

    @Test
    void customerOrderResponseIncludesOnlyTheirOwnDeliveryInformation() {
        User authenticatedUser = user();
        Order ownOrder = order();
        ownOrder.setUser(authenticatedUser);
        ownOrder.setExpectedDeliveryDate(LocalDate.of(2026, 12, 4));
        ownOrder.setDeliveryStatus("PREPARING");
        ownOrder.setDeliveryNotes("Call on arrival.");
        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(authenticatedUser));
        when(orderRepository.findById(100L)).thenReturn(Optional.of(ownOrder));

        OrderResponse response = service.getMyOrder("buyer@example.com", 100L);

        assertEquals(LocalDate.of(2026, 12, 4), response.getExpectedDeliveryDate());
        assertEquals("PREPARING", response.getDeliveryStatus());
        assertEquals("Call on arrival.", response.getDeliveryNotes());
    }

    private static CreateOrderRequest request(List<Long> crateIds) {
        CreateOrderRequest request = new CreateOrderRequest();
        request.setCustomerName("Buyer");
        request.setContactNumber("09123456789");
        request.setDeliveryAddress("Test address");
        request.setCrateIds(crateIds);
        request.setPaymentMethod("COD");
        return request;
    }

    private static User user() {
        User user = new User();
        user.setId(42L);
        user.setEmail("buyer@example.com");
        user.setName("Buyer");
        user.setPassword("hash");
        user.setRole("CUSTOMER");
        return user;
    }

    private static Product product(BigDecimal price) {
        Product product = new Product();
        product.setId(10L);
        product.setName("Lakatan");
        product.setPrice(price);
        product.setIsAvailable(true);
        product.setMinimumOrderQuantity(1);
        product.setStockQuantity(2);
        return product;
    }

    private static ProductCrate crate(Long id, Product product, String weight) {
        ProductCrate crate = new ProductCrate();
        crate.setId(id);
        crate.setProduct(product);
        crate.setWeightKg(new BigDecimal(weight));
        crate.setStatus(ProductCrate.Status.AVAILABLE);
        return crate;
    }

    private static Order order() {
        User user = user();
        Product product = product(new BigDecimal("50.00"));
        ProductCrate crate = crate(1L, product, "12.50");
        crate.setStatus(ProductCrate.Status.RESERVED);
        com.lakatango.backend.entity.OrderItem item =
                new com.lakatango.backend.entity.OrderItem();
        item.setCrate(crate);
        item.setProduct(product);
        item.setQuantity(1);
        item.setUnitPrice(new BigDecimal("50.00"));
        item.setSubtotal(new BigDecimal("625.00"));
        item.setCrateWeightKg(new BigDecimal("12.50"));
        Order order = new Order();
        order.setId(100L);
        order.setUser(user);
        order.setStatus("APPROVED");
        order.setPaymentMethod("COD");
        order.setPaymentStatus("UNPAID");
        order.setTotalPrice(new BigDecimal("625.00"));
        order.getOrderItems().add(item);
        item.setOrder(order);
        return order;
    }
}
