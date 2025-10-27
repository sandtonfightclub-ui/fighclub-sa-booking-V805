-- Migration: create_merch_store_tables
-- Created at: 1761320843

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  category TEXT NOT NULL,
  size_options TEXT[] NOT NULL,
  image_url TEXT,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Merch orders table
CREATE TABLE IF NOT EXISTS merch_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID,
  customer_email TEXT NOT NULL,
  selected_size TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payfast_payment_id TEXT,
  payment_status TEXT DEFAULT 'pending',
  product_name TEXT,
  product_image_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- RLS Policies for products (read-only for everyone)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to products" ON products
  FOR SELECT
  USING (true);

-- RLS Policies for merch_orders (allow insert via edge functions)
ALTER TABLE merch_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow insert via edge function" ON merch_orders
  FOR INSERT
  WITH CHECK (auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Allow read own orders" ON merch_orders
  FOR SELECT
  USING (auth.role() IN ('anon', 'service_role'));

-- Insert sample products
INSERT INTO products (name, price, category, size_options, image_url, description) VALUES
('Fight Club Red T-Shirt', 299.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/red-tshirt.jpg', 'Premium cotton Fight Club branded t-shirt in red'),
('Fight Club Black T-Shirt', 299.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/black-tshirt.jpg', 'Classic black Fight Club t-shirt'),
('Fight Club White T-Shirt', 299.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/white-tshirt.jpg', 'Clean white Fight Club t-shirt'),
('Fight Club Grey Tank Top', 249.00, 'shirts', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/grey-tank.jpg', 'Breathable tank top for training'),
('Fight Club Hoodie Black', 599.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/black-hoodie.jpg', 'Premium black hoodie with Fight Club logo'),
('Fight Club Hoodie Grey', 599.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/grey-hoodie.jpg', 'Comfortable grey hoodie'),
('Fight Club Hoodie Red', 649.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/red-hoodie.jpg', 'Bold red hoodie with embroidered logo'),
('Fight Club Zip Hoodie', 699.00, 'hoodies', ARRAY['S', 'M', 'L', 'XL'], '/images/merch/zip-hoodie.jpg', 'Premium zip-up hoodie'),
('Boxing Gloves Pro', 899.00, 'gloves', ARRAY['12 Oz', '14 Oz'], '/images/merch/boxing-gloves-pro.jpg', 'Professional boxing gloves'),
('Boxing Gloves Training', 699.00, 'gloves', ARRAY['12 Oz', '14 Oz'], '/images/merch/boxing-gloves-training.jpg', 'Training boxing gloves'),
('MMA Gloves', 599.00, 'gloves', ARRAY['12 Oz', '14 Oz'], '/images/merch/mma-gloves.jpg', 'Mixed martial arts training gloves'),
('Sparring Gloves', 799.00, 'gloves', ARRAY['12 Oz', '14 Oz'], '/images/merch/sparring-gloves.jpg', 'Heavy-duty sparring gloves'),
('Fight Club Snapback Cap', 249.00, 'caps', ARRAY['One Size'], '/images/merch/snapback-cap.jpg', 'Adjustable snapback cap with embroidered logo'),
('Fight Club Dad Cap', 199.00, 'caps', ARRAY['One Size'], '/images/merch/dad-cap.jpg', 'Classic dad cap style'),
('Fight Club Beanie Black', 149.00, 'beanies', ARRAY['One Size'], '/images/merch/beanie-black.jpg', 'Warm winter beanie in black'),
('Fight Club Beanie Grey', 149.00, 'beanies', ARRAY['One Size'], '/images/merch/beanie-grey.jpg', 'Comfortable grey beanie')
ON CONFLICT DO NOTHING;;