import fs from 'fs';

const files = ['App.tsx', 'components/SettingsPanel.tsx', 'components/ImageUploader.tsx'];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/\[var\(--bg-primary\)\]/g, 'bg-primary');
  content = content.replace(/\[var\(--bg-secondary\)\]/g, 'bg-secondary');
  content = content.replace(/\[var\(--bg-tertiary\)\]/g, 'bg-tertiary');
  content = content.replace(/\[var\(--text-primary\)\]/g, 'text-primary');
  content = content.replace(/\[var\(--text-secondary\)\]/g, 'text-secondary');
  content = content.replace(/\[var\(--border-color\)\]/g, 'border-color');
  content = content.replace(/\[var\(--input-bg\)\]/g, 'input-bg');
  fs.writeFileSync(file, content);
});
console.log('Done');
