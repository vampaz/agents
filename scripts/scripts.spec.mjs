import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { convertToAntigravity } from './agent_to_antigravity.mjs';
import { convertToClaude } from './agent_to_claude.mjs';
import { convertToCodex, listCodexAgents } from './agent_to_codex.mjs';
import { parseFrontmatter, parseYaml, serializeFrontmatter } from './lib/frontmatter.mjs';
import { validateAgentsDirectory, validateModelsYml } from './validate_agents.mjs';
import { validateSkillEntry } from './validate_skills.mjs';

test('parseYaml handles nested maps, sequences of maps, quoted scalars, and block scalars', () => {
  const yaml = [
    '# comment',
    'description: >-',
    '  Line one',
    '  line two',
    'mode: subagent',
    'steps: 60',
    'enabled: true',
    'permissions:',
    '  - action: edit',
    "    resource: '*'",
    '    effect: deny',
    '  - action: subagent',
    "    resource: '*'",
    '    effect: deny',
  ].join('\n');

  const parsed = parseYaml(yaml);
  assert.equal(parsed.description, 'Line one line two');
  assert.equal(parsed.mode, 'subagent');
  assert.equal(parsed.steps, 60);
  assert.equal(parsed.enabled, true);
  assert.deepEqual(
    parsed.permissions.map((p) => ({ ...p })),
    [
      { action: 'edit', resource: '*', effect: 'deny' },
      { action: 'subagent', resource: '*', effect: 'deny' },
    ],
  );
});

test('parseFrontmatter accepts CRLF and rejects duplicate keys', () => {
  const crlf = '---\r\nname: demo\r\ndescription: Hello\r\n---\r\nBody\r\n';
  const { frontmatter, body } = parseFrontmatter(crlf);
  assert.equal(frontmatter.name, 'demo');
  assert.equal(body, 'Body\n');

  assert.throws(() => parseFrontmatter('---\nname: a\nname: b\n---\n'), /duplicate key/);
});

test('convertToClaude maps permissions, warns on unknown actions, and respects pins', () => {
  const warnings = [];
  const source = [
    '---',
    'description: Watches checks',
    'mode: subagent',
    'model: openai/gpt-6-luna',
    'permissions:',
    '  - action: edit',
    "    resource: '*'",
    '    effect: deny',
    '  - action: mystery',
    "    resource: '*'",
    '    effect: deny',
    '---',
    '',
    'Watch carefully.',
  ].join('\n');

  const out = convertToClaude(
    '/tmp/watcher.md',
    source,
    { watcher: { claude: 'haiku' } },
    (msg) => warnings.push(msg),
  );

  const { frontmatter, body } = parseFrontmatter(out);
  assert.equal(frontmatter.name, 'watcher');
  assert.equal(frontmatter.model, 'haiku');
  assert.equal(frontmatter.disallowedTools, 'Edit, Write, NotebookEdit');
  assert.equal(body.trim(), 'Watch carefully.');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /unknown permission action 'mystery'/);
});

test('convertToCodex emits valid TOML and ignores empty codex pins in list', () => {
  assert.deepEqual(
    listCodexAgents({ watcher: { codex: 'gpt-6-luna#medium' }, empty: { codex: '   ' } }),
    ['watcher'],
  );

  const source = [
    '---',
    'description: Watches checks',
    'mode: subagent',
    'permissions:',
    '  - action: edit',
    "    resource: '*'",
    '    effect: deny',
    '---',
    '',
    'Watch carefully.',
  ].join('\n');

  const toml = convertToCodex(
    '/tmp/watcher.md',
    source,
    { watcher: { codex: 'gpt-6-luna#medium' } },
    () => {},
  );

  assert.match(toml, /name = "watcher"/);
  assert.match(toml, /model = "gpt-6-luna"/);
  assert.match(toml, /model_reasoning_effort = "medium"/);
  assert.match(toml, /Do not create, edit, or delete files\./);
});

test('convertToAntigravity maps model pins, tools, shell deny policy, and denied instructions', () => {
  const source = [
    '---',
    'description: Reviews code',
    'mode: subagent',
    'permissions:',
    '  - action: edit',
    "    resource: '*'",
    '    effect: deny',
    '  - action: shell',
    "    resource: '*'",
    '    effect: deny',
    '---',
    '',
    'Review carefully.',
  ].join('\n');

  const out = convertToAntigravity(
    '/tmp/review.md',
    source,
    { review: { antigravity: 'flash' } },
    () => {},
  );

  const { frontmatter, body } = parseFrontmatter(out);
  assert.equal(frontmatter.name, 'review');
  assert.deepEqual(frontmatter.tools, [
    'read_file',
    'search_web',
    'schedule',
    'manage_task',
    'send_message',
  ]);
  assert.equal(frontmatter.subagent, true);
  assert.equal(frontmatter.mainAgent, false);
  assert.equal(frontmatter.model, 'flash');
  assert.equal(frontmatter.commandExecutionPolicy, 'off');
  assert.match(body, /Do not create, edit, or delete files\./);
  assert.match(body, /Do not run shell commands\./);
});

test('convertToAntigravity derives tools for watcher, editor-only, and unrestricted agents', () => {
  const watcherSource = [
    '---',
    'description: Watches CI runs',
    'mode: subagent',
    'permissions:',
    '  - action: edit',
    "    resource: '*'",
    '    effect: deny',
    '  - action: subagent',
    "    resource: '*'",
    '    effect: deny',
    '---',
    '',
    'Watch target.',
  ].join('\n');

  const watcherOut = convertToAntigravity(
    '/tmp/watcher.md',
    watcherSource,
    { watcher: { antigravity: 'flash' } },
    () => {},
  );
  const watcherParsed = parseFrontmatter(watcherOut);
  assert.deepEqual(watcherParsed.frontmatter.tools, [
    'read_file',
    'search_web',
    'schedule',
    'manage_task',
    'send_message',
    'run_command',
  ]);
  assert.equal(watcherParsed.frontmatter.commandExecutionPolicy, undefined);
  assert.match(watcherParsed.body, /Do not create, edit, or delete files\./);
  assert.match(watcherParsed.body, /Do not launch other agents\./);

  const docsSource = [
    '---',
    'description: Writes docs',
    'mode: subagent',
    'permissions:',
    '  - action: shell',
    "    resource: '*'",
    '    effect: deny',
    '---',
    '',
    'Write clearly.',
  ].join('\n');

  const docsParsed = parseFrontmatter(convertToAntigravity('/tmp/docs-writer.md', docsSource, {}, () => {}));
  assert.deepEqual(docsParsed.frontmatter.tools, [
    'read_file',
    'search_web',
    'schedule',
    'manage_task',
    'send_message',
    'edit_file',
    'write_file',
  ]);
  assert.equal(docsParsed.frontmatter.commandExecutionPolicy, 'off');

  const fullSource = '---\ndescription: Simplifies code\nmode: subagent\n---\n\nSimplify.\n';
  const fullParsed = parseFrontmatter(convertToAntigravity('/tmp/code-simplifier.md', fullSource, {}, () => {}));
  assert.deepEqual(fullParsed.frontmatter.tools, [
    'read_file',
    'search_web',
    'schedule',
    'manage_task',
    'send_message',
    'edit_file',
    'write_file',
    'run_command',
  ]);
  assert.equal(fullParsed.frontmatter.commandExecutionPolicy, undefined);
});

test('validateAgentsDirectory rejects unknown schema and validates models.yml', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agents-test-'));
  try {
    writeFileSync(
      join(dir, 'watcher.md'),
      '---\ndescription: Watch\nmode: subagent\n---\nBody\n',
    );
    writeFileSync(
      join(dir, 'models.yml'),
      'watcher:\n  claude: haiku\n  codex: gpt-6-luna#medium\n  antigravity: flash\nghost:\n  claude: haiku\n',
    );

    assert.throws(() => validateAgentsDirectory(dir, 'bogus'), /Unknown schema/);
    const pinErrors = validateModelsYml(dir);
    assert.equal(pinErrors.length, 1);
    assert.match(pinErrors[0], /ghost/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validateSkillEntry catches unknown fields and directory mismatches', () => {
  assert.deepEqual(
    validateSkillEntry('my-skill', '---\nname: my-skill\ndescription: Does work\n---\n'),
    [],
  );

  const errs = validateSkillEntry(
    'my-skill',
    '---\nname: other-skill\ndescription: Does work\nreferences:\n  - a\n---\n',
  );
  assert.equal(errs.length, 2);
  assert.match(errs.join(' '), /unknown frontmatter keys: references/);
  assert.match(errs.join(' '), /does not match directory/);
});

test('serializeFrontmatter quotes values with colons cleanly and round-trips arrays', () => {
  const out = serializeFrontmatter({
    name: 'demo',
    description: 'Key: value',
    tools: ['read_file', 'run_command', 'flag: yes', '- item'],
    empty: [],
    subagent: true,
  });
  const { frontmatter } = parseFrontmatter(`${out}\nBody\n`);
  assert.equal(frontmatter.name, 'demo');
  assert.equal(frontmatter.description, 'Key: value');
  assert.deepEqual(frontmatter.tools, ['read_file', 'run_command', 'flag: yes', '- item']);
  assert.deepEqual(frontmatter.empty, []);
  assert.equal(frontmatter.subagent, true);

  assert.throws(
    () => serializeFrontmatter({ tools: [{ bad: true }] }),
    /non-scalar array item/,
  );
});

test('validateAgentsDirectory validates antigravity tools entries', () => {
  const dir = mkdtempSync(join(tmpdir(), 'antigravity-tools-test-'));
  try {
    writeFileSync(
      join(dir, 'good.md'),
      '---\nname: good\ndescription: Good agent\ntools:\n  - read_file\n  - run_command\n---\nBody\n',
    );
    writeFileSync(
      join(dir, 'unknown-tool.md'),
      '---\nname: unknown-tool\ndescription: Bad tool\ntools:\n  - read_file\n  - bash\n---\nBody\n',
    );
    writeFileSync(
      join(dir, 'non-array.md'),
      '---\nname: non-array\ndescription: Scalar tools\ntools: read_file\n---\nBody\n',
    );
    writeFileSync(
      join(dir, 'empty-entry.md'),
      '---\nname: empty-entry\ndescription: Empty tool entry\ntools:\n  - ""\n---\nBody\n',
    );

    const { failures, results } = validateAgentsDirectory(dir, 'antigravity');
    assert.equal(failures, 3);
    const byMessage = results.map((r) => r.message).join('\n');
    assert.match(byMessage, /OK\s+good\.md.*tools=2/);
    assert.match(byMessage, /FAIL unknown-tool\.md: unknown antigravity tools \["bash"\]/);
    assert.match(byMessage, /FAIL non-array\.md: tools must be an array/);
    assert.match(byMessage, /FAIL empty-entry\.md: invalid tools entries ""/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('parseYaml handles sequence mapping items with extra spaces after dash', () => {
  const yaml = [
    'permissions:',
    '  -   action: edit',
    "      resource: '*'",
    '      effect: deny',
  ].join('\n');
  const parsed = parseYaml(yaml);
  assert.deepEqual(
    parsed.permissions.map((p) => ({ ...p })),
    [{ action: 'edit', resource: '*', effect: 'deny' }],
  );
});
