/** @type {import("@commitlint/types").UserConfig} */
export default {
  // 忽略提交信息中包含特定关键词（例如 'init'）的提交
  // 这意味着，如果提交信息包含 'init'，该提交将不会被 commitlint 校验
  ignores: [commit => commit.includes('init')],

  // 使用默认的 commitlint 配置，基于约定的规范
  // '@commitlint/config-conventional' 是基于标准 Git 提交规范的配置，它会强制提交信息符合某种格式
  extends: ['@commitlint/config-conventional'],

  // 自定义规则，覆盖默认规则，确保提交信息符合团队规范
  rules: {
    // 'body-leading-blank': 提交信息的 body 部分（详细描述）必须以空行开头
    // 数值 '2' 表示这是一个强制规则，'always' 表示总是要求空行
    'body-leading-blank': [2, 'always'],

    // 'footer-leading-blank': 提交信息的 footer 部分（通常是关闭的 issue 或参考的 bug 相关信息）必须以空行开头
    // 数值 '1' 表示这是一个警告规则，'always' 表示总是要求空行
    'footer-leading-blank': [1, 'always'],

    // 'header-max-length': 限制提交信息的 header 部分（类型 + 简短描述）最大字符长度为 108 个字符
    // 数值 '2' 表示这是一个强制规则，'always' 表示始终强制执行，108 是最大字符数
    'header-max-length': [2, 'always', 108],

    // 'subject-empty': 提交信息的 subject（主题）不能为空
    // 数值 '2' 表示这是一个强制规则，'never' 表示绝不允许为空
    'subject-empty': [2, 'never'],

    // 'type-empty': 提交信息的 type（类型）不能为空
    // 数值 '2' 表示这是一个强制规则，'never' 表示绝不允许为空
    'type-empty': [2, 'never'],

    // 'subject-case': 对提交信息的 subject 大小写不做强制要求
    // 数值 '0' 表示此规则不强制执行，允许任意大小写
    'subject-case': [0],

    // 'type-enum': 提交信息的 type 必须是预定义的类型之一
    // 数值 '2' 表示这是一个强制规则，'always' 表示总是要求遵守这个规则
    // 以下是允许的提交类型：
    'type-enum': [
      2, // 错误级别：2 表示必须遵守
      'always',
      [
        'feat', // 新功能（feature）
        'fix', // 修复 Bug
        'docs', // 文档更新
        'style', // 代码格式修改（不影响功能，例如空格、格式化等）
        'refactor', // 代码重构（既不是新增功能也不是修复 Bug）
        'perf', // 性能优化
        'test', // 添加或修改测试
        'chore', // 构建过程或辅助工具的变动（如更新依赖、构建工具等）
        'revert', // 回滚提交
        'ci', // 持续集成相关更改
        'build', // 构建系统或依赖相关的更改
      ],
    ],
  },
}
