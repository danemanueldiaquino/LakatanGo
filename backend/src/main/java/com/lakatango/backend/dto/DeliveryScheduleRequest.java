package com.lakatango.backend.dto;

import java.time.LocalDate;

public record DeliveryScheduleRequest(LocalDate expectedDeliveryDate, String deliveryNotes) {
}
