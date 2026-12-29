-- Adds three fictional profiles. Run it once, after schema.sql.
-- id and created_at are not listed here, PostgreSQL fills them in.
INSERT INTO profiles (name, email, professional_title, bio)
VALUES
    ('Aruzhan Sarsenova', 'aruzhan@example.com', 'Backend Developer', 'I build REST APIs with Node.js.'),
    ('Timur Akhmetov', 'timur@example.com', 'Frontend Developer', 'I build web interfaces with React.'),
    ('Madina Omarova', 'madina@example.com', 'Data Analyst', 'I turn data into clear reports.');
