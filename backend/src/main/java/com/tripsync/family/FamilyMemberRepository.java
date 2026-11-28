package com.tripsync.family;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FamilyMemberRepository extends JpaRepository<FamilyMember, UUID> {
    
    Optional<FamilyMember> findByFamilyIdAndUserId(UUID familyId, UUID userId);

    @Query("SELECT fm FROM FamilyMember fm WHERE fm.family.id = :familyId")
    List<FamilyMember> findByFamilyId(@Param("familyId") UUID familyId);

    boolean existsByFamilyIdAndUserId(UUID familyId, UUID userId);
}