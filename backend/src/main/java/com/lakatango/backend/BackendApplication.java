package com.lakatango.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;

@SpringBootApplication
public class BackendApplication {

	public static void main(String[] args) {
		SpringApplication application = new SpringApplication(BackendApplication.class);
		application.addListeners(
				(ApplicationListener<ApplicationEnvironmentPreparedEvent>) event ->
						System.out.println(event.getEnvironment().getProperty(
								"spring.datasource.username")));
		application.run(args);
	}

}
