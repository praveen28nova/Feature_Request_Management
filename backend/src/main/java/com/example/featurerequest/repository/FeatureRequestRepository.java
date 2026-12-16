package com.example.featurerequest.repository;

import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Visibility;
import com.example.featurerequest.model.FeatureRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface FeatureRequestRepository extends MongoRepository<FeatureRequest, String> {
    Optional<FeatureRequest> findByRequestNo(String requestNo);
    boolean existsByNormalizedTitle(String normalizedTitle);
    boolean existsByNormalizedTitleAndIdNot(String normalizedTitle, String id);
    boolean existsByRequestNo(String requestNo);

    Page<FeatureRequest> findByCreatedByUserId(String userId, Pageable pageable);
    Page<FeatureRequest> findByCreatedByUserIdAndStatus(String userId, FeatureStatus status, Pageable pageable);
    Page<FeatureRequest> findByStatus(FeatureStatus status, Pageable pageable);
    Page<FeatureRequest> findByVisibility(Visibility visibility, Pageable pageable);
    Page<FeatureRequest> findByStatusAndVisibility(FeatureStatus status, Visibility visibility, Pageable pageable);
}
