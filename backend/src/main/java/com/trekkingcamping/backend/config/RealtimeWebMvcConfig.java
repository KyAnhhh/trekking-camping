package com.trekkingcamping.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class RealtimeWebMvcConfig implements WebMvcConfigurer {

    private final RealtimeBroadcastInterceptor interceptor;

    public RealtimeWebMvcConfig(RealtimeBroadcastInterceptor interceptor) {
        this.interceptor = interceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(interceptor).addPathPatterns("/api/**");
    }
}
