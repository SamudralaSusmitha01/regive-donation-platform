-- ============================================================
-- Sample seed data — lets you query something real right away.
-- ============================================================

INSERT INTO donors (name, email, phone, address) VALUES
  ('Asha Rao', 'asha.rao@example.com', '9876500001', 'Banjara Hills, Hyderabad'),
  ('Vikram Shah', 'vikram.shah@example.com', '9876500002', 'Gachibowli, Hyderabad');

INSERT INTO ngos (name, email, phone, address, verified) VALUES
  ('Hope Foundation', 'contact@hopefoundation.org', '9876511001', 'Secunderabad, Hyderabad', true),
  ('Shelter Trust', 'contact@sheltertrust.org', '9876511002', 'Madhapur, Hyderabad', true);

INSERT INTO ngo_demands (ngo_id, category, item_label, quantity_needed, priority, expiry_date)
SELECT id, 'clothing', 'Winter jackets', 20, 'high', CURRENT_DATE + INTERVAL '30 days'
FROM ngos WHERE name = 'Hope Foundation';

INSERT INTO ngo_demands (ngo_id, category, item_label, quantity_needed, priority, expiry_date)
SELECT id, 'food', 'Rice bags', 50, 'urgent', CURRENT_DATE + INTERVAL '10 days'
FROM ngos WHERE name = 'Hope Foundation';

INSERT INTO ngo_demands (ngo_id, category, item_label, quantity_needed, priority, expiry_date)
SELECT id, 'books', 'Children''s story books', 30, 'medium', CURRENT_DATE + INTERVAL '45 days'
FROM ngos WHERE name = 'Shelter Trust';

INSERT INTO donation_submissions (donor_id, status)
SELECT id, 'submitted' FROM donors WHERE email = 'asha.rao@example.com';

INSERT INTO donation_items (submission_id, category, label, quantity, confidence)
SELECT s.id, 'clothing', 'Winter jacket', 3, 0.91
FROM donation_submissions s
JOIN donors d ON d.id = s.donor_id
WHERE d.email = 'asha.rao@example.com';
