package com.lakatango.backend.repository;

import com.lakatango.backend.entity.CustomerNotification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CustomerNotificationRepository extends JpaRepository<CustomerNotification, Long> {
    @EntityGraph(attributePaths = "relatedOrder")
    List<CustomerNotification> findTop50ByUser_IdOrderByCreatedAtDesc(Long userId);

    long countByUser_IdAndReadFalse(Long userId);

    Optional<CustomerNotification> findByIdAndUser_Id(Long id, Long userId);

    @Modifying
    @Query("update CustomerNotification notification set notification.read = true "
            + "where notification.user.id = :userId and notification.read = false")
    int markAllReadByUserId(@Param("userId") Long userId);
}
