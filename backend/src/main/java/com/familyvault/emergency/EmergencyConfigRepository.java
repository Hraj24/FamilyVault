package com.familyvault.emergency;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Repository
public interface EmergencyConfigRepository extends JpaRepository<EmergencyConfig, UUID> {

    Optional<EmergencyConfig> findByFamilyId(UUID familyId);

    List<EmergencyConfig> findByStatusIn(List<EmergencyStatus> statuses);
}
