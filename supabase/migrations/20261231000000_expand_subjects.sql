-- Expand subjects table to all 25 official JAMB UTME subjects

alter table public.subjects drop constraint if exists subjects_code_check;

alter table public.subjects add constraint subjects_code_check check (
  code in (
    'ENG', 'MTH', 'PHY', 'CHM', 'BIO',
    'AGR', 'ECO', 'COM', 'ACC', 'GOV',
    'LIT', 'CRS', 'IRS', 'GEO', 'HIS',
    'CSC', 'PHE', 'HEC', 'ART', 'MUS',
    'FRE', 'ARB', 'HAU', 'IGB', 'YOR'
  )
);

insert into public.subjects (code, name, exam_question_count, version) values
  ('ENG', 'Use of English', 60, 1),
  ('MTH', 'Mathematics', 40, 1),
  ('PHY', 'Physics', 40, 1),
  ('CHM', 'Chemistry', 40, 1),
  ('BIO', 'Biology', 40, 1),
  ('AGR', 'Agricultural Science', 40, 1),
  ('ECO', 'Economics', 40, 1),
  ('COM', 'Commerce', 40, 1),
  ('ACC', 'Principles of Accounts', 40, 1),
  ('GOV', 'Government', 40, 1),
  ('LIT', 'Literature in English', 40, 1),
  ('CRS', 'Christian Religious Studies', 40, 1),
  ('IRS', 'Islamic Religious Studies', 40, 1),
  ('GEO', 'Geography', 40, 1),
  ('HIS', 'History', 40, 1),
  ('CSC', 'Computer Studies', 40, 1),
  ('PHE', 'Physical & Health Education', 40, 1),
  ('HEC', 'Home Economics', 40, 1),
  ('ART', 'Fine Art', 40, 1),
  ('MUS', 'Music', 40, 1),
  ('FRE', 'French', 40, 1),
  ('ARB', 'Arabic', 40, 1),
  ('HAU', 'Hausa', 40, 1),
  ('IGB', 'Igbo', 40, 1),
  ('YOR', 'Yoruba', 40, 1)
on conflict (code) do update set
  name = excluded.name,
  exam_question_count = excluded.exam_question_count;
