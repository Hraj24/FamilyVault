package com.familyvault.family;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface FamilyRepository extends JpaRepository<Family, UUID> {

    Optional<Family> findByUniqueCode(String uniqueCode);

    boolean existsByUniqueCode(String uniqueCode);
}
