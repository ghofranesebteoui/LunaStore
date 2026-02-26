-- Script de création de la base de données eCom1.1
-- Exécutez ce script dans MySQL/phpMyAdmin

-- Suppression des tables existantes (dans l'ordre pour respecter les contraintes)
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `cart_items`;
DROP TABLE IF EXISTS `carts`;
DROP TABLE IF EXISTS `shipping_addresses`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

-- Création des tables
CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `price` DECIMAL(10,2) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `image_url` VARCHAR(500),
  `category_id` BIGINT,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `first_name` VARCHAR(100),
  `last_name` VARCHAR(100),
  `role` VARCHAR(50) NOT NULL DEFAULT 'USER',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `shipping_addresses` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `street` VARCHAR(255),
  `city` VARCHAR(100),
  `state` VARCHAR(100),
  `zip_code` VARCHAR(20),
  `country` VARCHAR(100),
  `phone` VARCHAR(20),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `carts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `cart_id` BIGINT NOT NULL,
  `product_id` BIGINT NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `total_amount` DECIMAL(10,2) NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  `shipping_address_id` BIGINT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`shipping_address_id`) REFERENCES `shipping_addresses`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT NOT NULL,
  `product_id` BIGINT NOT NULL,
  `quantity` INT NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_method` VARCHAR(50),
  `status` VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  `transaction_id` VARCHAR(255),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insertion de données de test - Produits Cosmétiques

-- Catégories
INSERT INTO `categories` (`name`) VALUES
('Soins du Visage'),
('Maquillage'),
('Soins du Corps'),
('Parfums'),
('Soins des Cheveux'),
('Soins des Mains');

-- Produits Cosmétiques
INSERT INTO `products` (`name`, `description`, `price`, `stock`, `image_url`, `category_id`) VALUES
-- Soins du Visage
('Crème Hydratante Bio', 'Crème hydratante enrichie en acide hyaluronique et vitamine E, pour tous types de peaux', 45.00, 80, 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500', 1),
('Sérum Anti-Âge', 'Sérum concentré en rétinol et collagène pour réduire les rides et ridules', 89.00, 60, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500', 1),
('Nettoyant Visage Doux', 'Gel nettoyant purifiant sans sulfates, adapté aux peaux sensibles', 28.00, 120, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500', 1),
('Masque Purifiant', 'Masque à l\'argile verte pour purifier et matifier la peau', 35.00, 90, 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=500', 1),
('Contour des Yeux', 'Soin anti-cernes et anti-poches enrichi en caféine', 52.00, 70, 'https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=500', 1),

-- Maquillage
('Rouge à Lèvres Mat', 'Rouge à lèvres longue tenue, fini mat velouté - Teinte Rouge Passion', 32.00, 150, 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500', 2),
('Palette Fards à Paupières', 'Palette de 12 teintes nude et smoky, haute pigmentation', 58.00, 85, 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=500', 2),
('Fond de Teint Fluide', 'Fond de teint couvrance moyenne, fini naturel - Plusieurs teintes disponibles', 42.00, 100, 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500', 2),
('Mascara Volume', 'Mascara effet volume intense et allongeant, waterproof', 26.00, 140, 'https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?w=500', 2),
('Blush Poudre', 'Blush poudre compacte pour un teint frais et lumineux', 29.00, 110, 'https://images.unsplash.com/photo-1596704017254-9b121068ec31?w=500', 2),

-- Soins du Corps
('Lait Corporel Nourrissant', 'Lait hydratant au beurre de karité et huile d\'amande douce', 38.00, 95, 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=500', 3),
('Gommage Corps Exfoliant', 'Gommage aux cristaux de sucre et huiles essentielles', 34.00, 75, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=500', 3),
('Huile Sèche Scintillante', 'Huile multi-usage pour corps et cheveux avec effet nacré', 44.00, 65, 'https://images.unsplash.com/photo-1571875257727-256c39da42af?w=500', 3),

-- Parfums
('Eau de Parfum Florale', 'Parfum féminin aux notes de jasmin, rose et musc blanc - 50ml', 95.00, 50, 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=500', 4),
('Eau de Toilette Fraîche', 'Parfum léger aux notes d\'agrumes et de bergamote - 100ml', 68.00, 60, 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=500', 4),
('Parfum Oriental', 'Eau de parfum intense aux notes de vanille et d\'ambre - 75ml', 125.00, 40, 'https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=500', 4),

-- Soins des Cheveux
('Shampooing Réparateur', 'Shampooing sans sulfates pour cheveux abîmés et secs', 32.00, 100, 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=500', 5),
('Masque Capillaire Intense', 'Masque nourrissant à l\'huile d\'argan et kératine', 48.00, 80, 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=500', 5),
('Sérum Anti-Frizz', 'Sérum lissant pour cheveux indisciplinés et frisottis', 36.00, 90, 'https://images.unsplash.com/photo-1571875257727-256c39da42af?w=500', 5),

-- Soins des Mains
('Crème Mains Réparatrice', 'Crème ultra-nourrissante pour mains sèches et abîmées', 18.00, 130, 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=500', 6),
('Vernis à Ongles', 'Vernis longue tenue, séchage rapide - Rose Nude', 15.00, 160, 'https://images.unsplash.com/photo-1610992015732-2449b76344bc?w=500', 6);

-- Utilisateur admin (mot de passe: admin123 - à hasher en production)
-- Note: Le mot de passe doit être hashé avec BCrypt dans votre application
INSERT INTO `users` (`email`, `password`, `first_name`, `last_name`, `role`) VALUES
('admin@lunastore.tn', '$2a$10$xqGpPvXxGxOxP5xGxOxGxOxGxOxGxOxGxOxGxOxGxOxGxOxGxOxGx', 'Admin', 'LunaStore', 'ADMIN');

-- Note: Pour le mot de passe admin, vous devrez le créer via votre application
-- ou utiliser un outil BCrypt pour hasher "admin123"
