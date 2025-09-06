export default {
  // 对 JavaScript、TypeScript 文件使用 ESLint 校验并自动修复
  '*.{js,jsx,ts,tsx}': [
    'eslint --fix',
    'git add', // 修复后将更改添加到 git 暂存区
  ],

  // 对 JSON 文件使用 ESLint 校验
  '*.json': [
    'eslint --fix',
    'git add',
  ],

  // 对 Vue 文件使用 ESLint 校验并自动修复
  '*.vue': [
    'eslint --fix',
    'git add',
  ],

  // 对 SCSS、Stylus 和 HTML 文件使用 Stylelint 校验并自动修复
  '*.{scss,styl,html}': [
    'stylelint --fix --allow-empty-input',
    'git add',
  ],

  // 对 Markdown 文件使用 Prettier 格式化
  '*.md': [
    'prettier --write',
    'git add',
  ],

  // 对其他类型的文件可以添加类似的格式化规则，例如对图片、字体等不做任何操作
}
