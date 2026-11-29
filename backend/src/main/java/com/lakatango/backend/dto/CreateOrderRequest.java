package com.lakatango.backend.dto;

import java.util.List;

public class CreateOrderRequest {
    private String customerName;
    private String contactNumber;
    private String deliveryAddress;
    private List<Long> crateIds;
    private String paymentMethod;
    private String gcashReferenceNumber;

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }
    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }
    public List<Long> getCrateIds() { return crateIds; }
    public void setCrateIds(List<Long> crateIds) { this.crateIds = crateIds; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getGcashReferenceNumber() { return gcashReferenceNumber; }
    public void setGcashReferenceNumber(String gcashReferenceNumber) {
        this.gcashReferenceNumber = gcashReferenceNumber;
    }
}
