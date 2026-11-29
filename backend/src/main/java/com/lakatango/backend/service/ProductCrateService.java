package com.lakatango.backend.service;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductCrateService {

    private final ProductCrateRepository productCrateRepository;
    private final ProductRepository productRepository;

    public ProductCrateService(
            ProductCrateRepository productCrateRepository,
            ProductRepository productRepository) {
        this.productCrateRepository = productCrateRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public ProductCrate registerCrate(Long productId, BigDecimal weightKg) {
        validateWeight(weightKg);
        Product product = findProductForUpdate(productId);

        ProductCrate crate = new ProductCrate();
        crate.setProduct(product);
        crate.setWeightKg(weightKg);
        crate.setStatus(ProductCrate.Status.AVAILABLE);
        crate.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        ProductCrate savedCrate = productCrateRepository.save(crate);
        synchronizeProductStock(product, productId);
        return savedCrate;
    }

    @Transactional
    public List<ProductCrate> registerCrates(Long productId, List<BigDecimal> weightsKg) {
        if (weightsKg == null || weightsKg.isEmpty()) {
            throw new IllegalArgumentException("At least one crate weight is required.");
        }
        weightsKg.forEach(ProductCrateService::validateWeight);

        Product product = findProductForUpdate(productId);
        List<ProductCrate> crates = new ArrayList<>(weightsKg.size());
        for (BigDecimal weightKg : weightsKg) {
            ProductCrate crate = new ProductCrate();
            crate.setProduct(product);
            crate.setWeightKg(weightKg);
            crate.setStatus(ProductCrate.Status.AVAILABLE);
            crate.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));
            crates.add(crate);
        }

        List<ProductCrate> savedCrates = productCrateRepository.saveAll(crates);
        synchronizeProductStock(product, productId);
        return savedCrates;
    }

    @Transactional(readOnly = true)
    public List<ProductCrate> getCratesForProduct(Long productId) {
        return productCrateRepository.findByProduct_Id(productId);
    }

    @Transactional(readOnly = true)
    public List<ProductCrate> getAvailableCratesForProduct(Long productId) {
        return productCrateRepository.findByProduct_IdAndStatus(
                productId,
                ProductCrate.Status.AVAILABLE);
    }

    @Transactional(readOnly = true)
    public ProductCrate getCrateById(Long crateId) {
        return productCrateRepository.findById(crateId)
                .orElseThrow(() -> crateNotFound(crateId));
    }

    @Transactional(readOnly = true)
    public ProductCrate getCrateByIdAndProductId(Long crateId, Long productId) {
        return productCrateRepository.findByIdAndProduct_Id(crateId, productId)
                .orElseThrow(() -> crateNotFound(crateId));
    }

    @Transactional(readOnly = true)
    public long countAvailableCrates(Long productId) {
        return productCrateRepository.countByProduct_IdAndStatus(
                productId,
                ProductCrate.Status.AVAILABLE);
    }

    @Transactional
    public ProductCrate updateCrateStatus(Long crateId, ProductCrate.Status newStatus) {
        if (newStatus == null) {
            throw new IllegalArgumentException("Crate status is required.");
        }

        ProductCrate crate = productCrateRepository.findByIdForUpdate(crateId)
                .orElseThrow(() -> crateNotFound(crateId));
        Long productId = crate.getProduct().getId();
        Product product = findProductForUpdate(productId);

        if (crate.getStatus() == newStatus) {
            return crate;
        }

        crate.setStatus(newStatus);
        ProductCrate savedCrate = productCrateRepository.save(crate);
        synchronizeProductStock(product, productId);
        return savedCrate;
    }

    private Product findProductForUpdate(Long productId) {
        return productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Product with ID " + productId + " was not found."));
    }

    private void synchronizeProductStock(Product product, Long productId) {
        long availableCrateCount = productCrateRepository.countByProduct_IdAndStatus(
                productId,
                ProductCrate.Status.AVAILABLE);
        product.setStockQuantity(Math.toIntExact(availableCrateCount));
        productRepository.save(product);
    }

    private static void validateWeight(BigDecimal weightKg) {
        if (weightKg == null || weightKg.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Crate weight must be greater than zero.");
        }

        BigDecimal normalizedWeight = weightKg.stripTrailingZeros();
        int integerDigits = normalizedWeight.precision() - normalizedWeight.scale();
        if (normalizedWeight.scale() > 2 || integerDigits > 6) {
            throw new IllegalArgumentException(
                    "Crate weight must fit the database precision without rounding.");
        }
    }

    private static EntityNotFoundException crateNotFound(Long crateId) {
        return new EntityNotFoundException("Product crate with ID " + crateId + " was not found.");
    }
}
