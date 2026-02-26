package com.project.service;

import com.project.entity.Order;
import com.project.entity.OrderItem;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.text.DecimalFormat;
import java.time.format.DateTimeFormatter;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    
    @Value("${app.email.from}")
    private String fromEmail;
    
    @Value("${app.email.enabled:true}")
    private boolean emailEnabled;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOrderConfirmationEmail(Order order) {
        if (!emailEnabled) {
            System.out.println("📧 Email disabled - skipping order confirmation email");
            return;
        }
        
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(order.getUser().getEmail());
            helper.setSubject("Confirmation de commande #" + order.getId());
            
            String htmlContent = buildOrderConfirmationEmail(order);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            System.out.println("✅ Order confirmation email sent to: " + order.getUser().getEmail());
            
        } catch (MessagingException e) {
            System.err.println("❌ Failed to send order confirmation email: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private String buildOrderConfirmationEmail(Order order) {
        DecimalFormat df = new DecimalFormat("#,##0.000");
        DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy à HH:mm");
        
        StringBuilder itemsHtml = new StringBuilder();
        for (OrderItem item : order.getOrderItems()) {
            itemsHtml.append(String.format(
                "<tr>" +
                "  <td style='padding: 10px; border-bottom: 1px solid #eee;'>%s</td>" +
                "  <td style='padding: 10px; border-bottom: 1px solid #eee; text-align: center;'>%d</td>" +
                "  <td style='padding: 10px; border-bottom: 1px solid #eee; text-align: right;'>%s TND</td>" +
                "</tr>",
                item.getProduct().getName(),
                item.getQuantity(),
                df.format(item.getPrice())
            ));
        }

        // 🔥 Correction ici → utilisation du username
        String fullName = order.getUser().getUsername();

        return String.format("""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #2d5a3d; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { background-color: #fff; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px; }
                    .order-info { background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px; }
                    .items-table { width: 100%%; border-collapse: collapse; margin: 20px 0; }
                    .items-table th { background-color: #2d5a3d; color: white; padding: 12px; text-align: left; }
                    .total { font-size: 18px; font-weight: bold; color: #2d5a3d; text-align: right; margin-top: 20px; }
                    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; }
                    .button { display: inline-block; background-color: #2d5a3d; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>✓ Commande Confirmée</h1>
                    </div>
                    <div class="content">
                        <p>Bonjour <strong>%s</strong>,</p>
                        
                        <p>Merci pour votre commande ! Nous avons bien reçu votre demande et nous la traitons actuellement.</p>
                        
                        <div class="order-info">
                            <strong>Numéro de commande :</strong> #%d<br>
                            <strong>Date :</strong> %s<br>
                            <strong>Statut :</strong> %s
                        </div>
                        
                        <h3>Adresse de livraison :</h3>
                        <p>
                            %s<br>
                            %s, %s %s<br>
                            %s
                        </p>
                        
                        <h3>Détails de la commande :</h3>
                        <table class="items-table">
                            <thead>
                                <tr>
                                    <th>Produit</th>
                                    <th style="text-align: center;">Quantité</th>
                                    <th style="text-align: right;">Prix</th>
                                </tr>
                            </thead>
                            <tbody>
                                %s
                            </tbody>
                        </table>
                        
                        <div class="total">
                            Total : %s TND
                        </div>
                        
                        <center>
                            <a href="http://localhost:4200/orders" class="button">Suivre ma commande</a>
                        </center>
                        
                        <p>Si vous avez des questions concernant votre commande, n'hésitez pas à nous contacter.</p>
                        
                        <div class="footer">
                            <p>Merci de votre confiance !</p>
                            <p style="font-size: 12px; color: #999;">
                                Ceci est un email automatique, merci de ne pas y répondre.
                            </p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
            """,
            fullName,
            order.getId(),
            order.getOrderDate().format(dateFormatter),
            order.getStatus().toString(),
            order.getShippingAddress().getStreetAddress(),
            order.getShippingAddress().getCity(),
            order.getShippingAddress().getState(),
            order.getShippingAddress().getZipCode(),
            order.getShippingAddress().getCountry(),
            itemsHtml.toString(),
            df.format(order.getTotalPrice())
        );
    }
}
