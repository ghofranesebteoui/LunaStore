package com.project.security;

import java.io.IOException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import com.project.service.UserServiceImpl;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class JwtFilter extends OncePerRequestFilter {
	
	private final UserServiceImpl userServiceImpl;
	private final JwtUtils jwtUtils;
	
	public JwtFilter(UserServiceImpl userServiceImpl, JwtUtils jwtUtils) {
		super();
		this.userServiceImpl = userServiceImpl;
		this.jwtUtils = jwtUtils;
	}
	
	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) 
			throws ServletException, IOException {
		
		// ===== AJOUT CRUCIAL : Gérer les requêtes OPTIONS (preflight CORS) =====
		if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
			response.setStatus(HttpServletResponse.SC_OK);
			filterChain.doFilter(request, response);
			return;
		}
		
		final String authorizationHeader = request.getHeader("Authorization");
		
		String username = null;
		String jwt = null;
		
		if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
			jwt = authorizationHeader.substring(7);
			try {
				username = jwtUtils.extractUsername(jwt);
			} catch (Exception e) {
				// Log l'erreur mais ne bloquez pas la requête
				logger.error("Erreur lors de l'extraction du username du JWT: " + e.getMessage());
			}
		}
		
		if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
			try {
				UserDetails userDetails = userServiceImpl.loadUserByUsername(username);
				
				if (jwtUtils.validateToken(jwt, userDetails)) {
					var usernamePasswordAuthenticationToken = 
						new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
					usernamePasswordAuthenticationToken.setDetails(
						new WebAuthenticationDetailsSource().buildDetails(request));
					SecurityContextHolder.getContext().setAuthentication(usernamePasswordAuthenticationToken);
				}
			} catch (Exception e) {
				logger.error("Erreur lors de la validation du JWT: " + e.getMessage());
			}
		}
		
		filterChain.doFilter(request, response);
	}
}