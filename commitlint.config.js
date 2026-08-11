// Enforces conventional commits so semantic-release's commit-analyzer has clean
// input. A commit that doesn't match the spec is rejected pre-push — the
// release's version number is only as trustworthy as the commits it reads.
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat', 'fix', 'perf', 'docs', 'spec',
        'refactor', 'test', 'ci', 'chore', 'build',
      ],
    ],
    'subject-case': [0],
    'subject-empty': [2, 'never'],
    'type-empty': [2, 'never'],
    'body-max-line-length': [2, 'always', 140],
  },
};
