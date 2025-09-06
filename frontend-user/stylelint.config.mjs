export default {
  // 基础配置，继承现有的 Stylelint 配置规则
  extends: [
    'stylelint-config-standard', // 使用标准 Stylelint 配置
    'stylelint-config-recess-order', // 使用 Recess 标准属性排序
  ],

  // 插件
  plugins: ['stylelint-scss'],

  // 覆盖规则，指定解析器
  overrides: [
    {
      files: ['**/*.{css,html,vue}'], // 针对 CSS、HTML 和 Vue 文件
      customSyntax: 'postcss-html', // 使用 postcss-html 解析器
    },
    {
      files: ['**/*.scss'], // 针对 SCSS 文件
      customSyntax: 'postcss-scss', // 使用 postcss-scss 解析器
      rules: {
        // 禁用 SCSS 特定规则
        'scss/percent-placeholder-pattern': null,
        'scss/at-mixin-pattern': null,
      },
    },
  ],

  // 自定义规则
  rules: {
    // 允许范围表示法和部分未知语法，适配项目需求
    'media-feature-range-notation': null,
    'selector-not-notation': null,
    'import-notation': null,
    'function-no-unknown': null,
    'selector-class-pattern': null,

    // 伪类和伪元素配置
    'selector-pseudo-class-no-unknown': [
      true,
      {
        ignorePseudoClasses: ['global', 'deep'], // 允许 `global` 和 `deep`
      },
    ],
    'selector-pseudo-element-no-unknown': [
      true,
      {
        ignorePseudoElements: ['v-deep', ':deep'], // 允许 `v-deep` 和 `:deep`
      },
    ],

    // @规则配置
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'variants',
          'responsive',
          'screen',
          'function',
          'if',
          'each',
          'include',
          'mixin',
          'extend',
          'use',
        ],
      },
    ],

    // 其他通用规则
    'no-empty-source': null,
    'named-grid-areas-no-invalid': null,
    'no-descending-specificity': null,
    'font-family-no-missing-generic-family-keyword': null,
    'unit-no-unknown': [true, { ignoreUnits: ['rpx'] }], // 允许 `rpx` 单位

    // 样式排序规则
    'order/order': [
      [
        'dollar-variables', // SCSS 变量
        'custom-properties', // 自定义属性
        'at-rules', // @规则
        'declarations', // 样式声明
        { type: 'at-rule', name: 'supports' },
        { type: 'at-rule', name: 'media' },
        'rules', // 普通规则
      ],
      { severity: 'error' },
    ],

    // 保持规则前的空行一致性
    'rule-empty-line-before': [
      'always',
      {
        ignore: ['after-comment', 'first-nested'],
      },
    ],
  },

  // 忽略特定文件
  ignoreFiles: [
    '**/*.js',
    '**/*.jsx',
    '**/*.ts',
    '**/*.tsx',
  ],
}
