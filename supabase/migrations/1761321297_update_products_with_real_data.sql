-- Migration: update_products_with_real_data
-- Created at: 1761321297

-- Delete all existing placeholder products
DELETE FROM products;

-- Insert real products from Fight Club SA shop
INSERT INTO products (name, description, price, category, size_options, image_url, stock_quantity, is_active) VALUES
('Beanie', 'Fight Club SA branded beanie', 249.00, 'beanies', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-12_27_19-PM-300x300.webp', 100, true),
('Bucket Hat', 'Fight Club SA branded bucket hat', 249.00, 'caps', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-12_30_14-PM-300x300.webp', 100, true),
('Trucker Cap', 'Fight Club SA branded trucker cap', 249.00, 'caps', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-12_23_25-PM-300x300.webp', 100, true),
('#SitWithUs Tee', 'Fight Club SA #SitWithUs t-shirt', 249.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/WhatsApp-Image-2025-05-09-at-12.15.41-300x300.webp', 100, true),
('Dont Play Tee', 'Fight Club SA Dont Play t-shirt', 249.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-11_27_07-AM-300x300.webp', 100, true),
('Humble Tee', 'Fight Club SA Humble t-shirt', 249.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/hit_hard_stay_humble_crown_fightclub-300x300.webp', 100, true),
('Rumble Tee', 'Fight Club SA Rumble t-shirt', 249.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-11_49_51-AM-300x300.webp', 100, true),
('Ladie''s Hoodie - Stay Humble', 'Fight Club SA Ladies hoodie with Stay Humble design', 899.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2023/09/WhatsApp-Image-2025-05-09-at-11.59.40-300x300.webp', 100, true),
('Men''s Hoodie - Born to Win', 'Fight Club SA Men''s hoodie with Born to Win design', 899.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2023/09/WhatsApp-Image-2025-05-08-at-19.52.22-300x300.jpeg', 100, true),
('Ladies''s Hoodie - Compton', 'Fight Club SA Ladies hoodie with Compton design', 899.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2023/09/WhatsApp-Image-2025-05-09-at-11.27.56-300x300.webp', 100, true),
('Men''s Hoodie - Rumble', 'Fight Club SA Men''s hoodie with Rumble design', 899.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2023/09/ChatGPT-Image-May-9-2025-10_45_42-AM-300x300.webp', 100, true),
('Men''s Hoodie - Dont Play', 'Fight Club SA Men''s hoodie with Dont Play design', 899.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/11/we_dont_play_boxing_hoodie-300x300.webp', 100, true),
('Gloves', 'Fight Club SA boxing gloves', 599.00, 'gloves', ARRAY['12 Oz', '14 Oz'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/kix_gloves_fightclub_style-1-300x300.webp', 100, true),
('Gym Bag', 'Fight Club SA gym bag', 899.00, 'bags', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2020/09/ChatGPT-Image-May-9-2025-04_44_13-PM-300x300.webp', 100, true),
('String Glove Bag', 'Fight Club SA string glove bag', 99.00, 'bags', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2025/05/ChatGPT-Image-May-9-2025-04_51_15-PM-300x300.webp', 100, true),
('Water Bottle', 'Fight Club SA water bottle', 149.00, 'accessories', ARRAY['One Size'], 'https://www.fightclubsa.co.za/wp-content/uploads/2025/05/ChatGPT-Image-May-9-2025-04_54_27-PM-300x300.webp', 100, true);;