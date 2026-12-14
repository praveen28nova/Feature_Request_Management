package com.example.featurerequest;

import com.example.featurerequest.repository.FeatureRequestRepository;
import com.example.featurerequest.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class FeatureRequestApplicationTests {

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private FeatureRequestRepository featureRequestRepository;

    @Autowired
    private ApplicationContext context;

    @Test
    void contextLoads() {
        assertThat(context).isNotNull();
    }
}
