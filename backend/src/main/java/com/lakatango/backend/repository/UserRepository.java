package com.lakatango.backend.repository;

import com.lakatango.backend.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    /** Finds a user by email, for example when looking up an account during login. */
    Optional<User> findByEmail(String email);

    /** Checks whether an email address is already associated with a user account. */
    boolean existsByEmail(String email);
}
