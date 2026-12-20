UPDATE `journeys`
SET
  `eyebrow` = '{"en":"Featured Journey","zh-Hans":"精选旅程","zh-Hant":"精選旅程"}',
  `updated_at` = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE `slug` = 'across-iberia'
  AND `eyebrow` LIKE '%Flagship Route%';
