export function parseSkillSet(value) {
  const source = String(value || '').trim();
  if (!source) return [];

  try {
    const records = JSON.parse(source);
    if (Array.isArray(records)) {
      return records
        .filter((record) => record && typeof record.name === 'string' && record.name.trim())
        .map((record, index) => ({
          id: String(record.id || `skill-${index}`),
          name: record.name.trim(),
          description: typeof record.description === 'string' ? record.description : '',
          published: record.published !== false
        }));
    }
  } catch {
    // Older skill sets are stored as one name per line.
  }

  return source
    .split('\n')
    .map((name, index) => ({
      id: `legacy-${index}`,
      name: name.trim(),
      description: '',
      published: true
    }))
    .filter((skill) => skill.name);
}
