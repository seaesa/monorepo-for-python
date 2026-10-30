// Project rules that no published lint plugin covers. Loaded by `tools/lint/oxlint.base.json`
// (`jsPlugins`) and scoped with `overrides` globs. This file is shared byte-for-byte by every repo
// built from the same template (`pnpm sync:check`): repo-specific values go in rule options, never here.
import path from 'node:path';

const HOOK_NAME = /^use[A-Z0-9]/;
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const USE_FILE = /^use-[a-z0-9-]+\.tsx?$/;

const toPosix = (file) => file.replaceAll('\\', '/');
const basename = (context) => path.basename(context.filename);
const firstOption = (context) => context.options?.[0] ?? {};
const toRegExps = (patterns = []) => patterns.map((pattern) => new RegExp(pattern));

function declaredNames(node) {
  if (!node) return [];
  if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') {
    return node.id ? [node.id] : [];
  }
  if (node.type === 'VariableDeclaration') {
    return node.declarations.filter((d) => d.id.type === 'Identifier').map((d) => d.id);
  }
  return [];
}

const exportedDeclaration = (statement) =>
  statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
    ? statement.declaration
    : statement;

/**
 * Hooks live in a `use-*.ts(x)` file named after them. Option `allowFiles`: extra regexps (tested
 * against the posix path) for role files that may hold several hooks, e.g. `\\.queries\\.ts$`.
 */
const hookFile = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { allowFiles: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const file = toPosix(context.filename);
    const allowFiles = toRegExps(firstOption(context).allowFiles);
    if (USE_FILE.test(basename(context)) || allowFiles.some((re) => re.test(file))) return {};
    const check = (id) => {
      if (id && HOOK_NAME.test(id.name)) {
        context.report({
          node: id,
          message: `Hook "${id.name}" must live in its own use-*.ts file (kebab-case of the hook name), not in ${basename(context)}.`,
        });
      }
    };
    return {
      Program(program) {
        for (const statement of program.body) {
          for (const id of declaredNames(exportedDeclaration(statement))) check(id);
        }
      },
    };
  },
};

/** `components/` holds React components (*.tsx, PascalCase exports) and nothing else. */
const componentsOnly = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    const file = basename(context);
    return {
      Program(program) {
        if (!file.endsWith('.tsx') || file.startsWith('use-')) {
          context.report({
            node: program,
            message: `components/ holds React components only (*.tsx). Move "${file}" to hooks/, lib/ or the feature folder that owns it.`,
          });
        }
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type') return;
        const ids = [
          ...declaredNames(node.declaration),
          ...node.specifiers.filter((s) => s.exportKind !== 'type').map((s) => s.exported),
        ];
        for (const id of ids) {
          if (id.type === 'Identifier' && !PASCAL_CASE.test(id.name)) {
            context.report({
              node: id,
              message: `components/ exports components only; move "${id.name}" to a use-*.ts hook or a lib/ module.`,
            });
          }
        }
      },
    };
  },
};

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white';
const COLOR_UTILITY =
  'bg|text|border(?:-[xytrblse])?|ring|ring-offset|outline|fill|stroke|from|via|to|divide|shadow|accent|caret|placeholder|decoration';
const RAW_COLOR = new RegExp(
  [
    `(?:^|[\\s:])(?:${COLOR_UTILITY})-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d+)?(?=$|[\\s"'\`])`,
    `(?:${COLOR_UTILITY})-\\[(?:#|rgb|hsl|oklch|color)`,
    '^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$',
    '^(?:rgba?|hsla?|oklch)\\(',
  ].join('|'),
);

/** Colors come from theme tokens; no Tailwind palette classes, hex, rgb, hsl or oklch literals. */
const noRawColor = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    const message =
      'Colors come from @repo/theme tokens (bg-background, text-muted-foreground, …); no Tailwind palette, hex or rgb values.';
    const check = (node, value) => {
      if (typeof value === 'string' && RAW_COLOR.test(value)) context.report({ node, message });
    };
    return {
      Literal(node) {
        check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked);
      },
    };
  },
};

const isEndpoint = (decorator) =>
  decorator.expression.type === 'CallExpression' &&
  decorator.expression.callee.type === 'Identifier' &&
  decorator.expression.callee.name === 'Endpoint';

/** NestJS: `@Endpoint(route)` handlers return `RouteResult<typeof route>` so the contract is checked. */
const endpointReturnType = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    return {
      MethodDefinition(node) {
        if (!node.decorators?.some(isEndpoint)) return;
        const returnType = node.value.returnType;
        const text = returnType ? context.sourceCode.getText(returnType) : '';
        if (!text.includes('RouteResult<')) {
          context.report({
            node: node.key,
            message:
              '@Endpoint handlers declare `: Promise<RouteResult<typeof route>>` (or `RouteResult<…>`) so the compiler checks them against the contract.',
          });
        }
      },
    };
  },
};

/** NestJS: business failures throw `AppException` (code + translated message), never a plain Error. */
const appExceptionOnly = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    return {
      ThrowStatement(node) {
        const thrown = node.argument;
        if (thrown.type !== 'NewExpression') return;
        if (thrown.callee.type === 'Identifier' && thrown.callee.name === 'AppException') return;
        context.report({
          node: thrown,
          message:
            'Business failures throw `new AppException(ErrorCode.X)` so clients get a code and a translated message; a plain Error becomes a 500.',
        });
      },
    };
  },
};

const USE_DATE_FNS = 'Dates: use `date-fns` (and the shared date helpers).';
const USE_ES_TOOLKIT = 'Utilities: use the platform or `es-toolkit`.';
const USE_ZUSTAND = 'Client state: use Zustand (`*-store.ts` / `store.ts`).';
const USE_REACT_QUERY = 'Server state: use React Query through the shared client package hooks.';
const USE_RHF = 'Forms: use react-hook-form with the zod resolver.';
const USE_ZOD = 'Schemas: use Zod (shared with the API contract).';
const USE_HUGEICONS =
  'Icons: use Hugeicons (`@hugeicons/core-free-icons` + `@hugeicons/react` / `@hugeicons/react-native`) on both platforms.';
const USE_TAILWIND = 'Styling: use Tailwind classes (Uniwind on mobile) and theme tokens.';
const USE_I18N = 'Text: use `@repo/i18n`.';
const USE_AHOOKS =
  'Generic React hooks: React itself and the stack first, then `ahooks`; no second hook library.';
const USE_SONNER = 'Toasts: use `sonner` (shadcn `Sonner`).';
const USE_BASE_UI =
  'Web primitives come from shadcn (`base-maia`, built on @base-ui/react): add them with the shadcn CLI.';
const USE_CLIENT =
  'HTTP goes through the shared API client package (typed routes / generated SDK).';

/** One library per problem. Option `allow`: `{ "<module>": ["<path fragment>", …] }` where it is legal. */
const BANNED_MODULES = {
  moment: USE_DATE_FNS,
  'moment-timezone': USE_DATE_FNS,
  dayjs: USE_DATE_FNS,
  luxon: USE_DATE_FNS,
  '@js-joda/core': USE_DATE_FNS,
  lodash: USE_ES_TOOLKIT,
  'lodash-es': USE_ES_TOOLKIT,
  underscore: USE_ES_TOOLKIT,
  ramda: USE_ES_TOOLKIT,
  remeda: USE_ES_TOOLKIT,
  radash: USE_ES_TOOLKIT,
  redux: USE_ZUSTAND,
  '@reduxjs/toolkit': USE_ZUSTAND,
  'react-redux': USE_ZUSTAND,
  jotai: USE_ZUSTAND,
  recoil: USE_ZUSTAND,
  mobx: USE_ZUSTAND,
  'mobx-react-lite': USE_ZUSTAND,
  valtio: USE_ZUSTAND,
  swr: USE_REACT_QUERY,
  '@apollo/client': USE_REACT_QUERY,
  urql: USE_REACT_QUERY,
  ky: USE_CLIENT,
  got: USE_CLIENT,
  ofetch: USE_CLIENT,
  'node-fetch': USE_CLIENT,
  'cross-fetch': USE_CLIENT,
  superagent: USE_CLIENT,
  axios: USE_CLIENT,
  formik: USE_RHF,
  'react-final-form': USE_RHF,
  'final-form': USE_RHF,
  '@tanstack/react-form': USE_RHF,
  yup: USE_ZOD,
  joi: USE_ZOD,
  valibot: USE_ZOD,
  superstruct: USE_ZOD,
  arktype: USE_ZOD,
  'io-ts': USE_ZOD,
  'class-validator': USE_ZOD,
  'class-transformer': USE_ZOD,
  'lucide-react': USE_HUGEICONS,
  'lucide-react-native': USE_HUGEICONS,
  'react-icons': USE_HUGEICONS,
  '@expo/vector-icons': USE_HUGEICONS,
  'react-native-vector-icons': USE_HUGEICONS,
  '@heroicons/react': USE_HUGEICONS,
  '@tabler/icons-react': USE_HUGEICONS,
  '@phosphor-icons/react': USE_HUGEICONS,
  'styled-components': USE_TAILWIND,
  '@emotion/react': USE_TAILWIND,
  '@emotion/styled': USE_TAILWIND,
  'react-intl': USE_I18N,
  'next-intl': USE_I18N,
  '@lingui/react': USE_I18N,
  'react-hot-toast': USE_SONNER,
  'react-toastify': USE_SONNER,
  'react-use': USE_AHOOKS,
  'usehooks-ts': USE_AHOOKS,
  '@uidotdev/usehooks': USE_AHOOKS,
  '@mantine/hooks': USE_AHOOKS,
  '@radix-ui': USE_BASE_UI,
};

/** ahooks is the fallback for generic hooks; these overlap with libraries the stack already uses. */
const BANNED_AHOOKS = {
  useRequest: USE_REACT_QUERY,
  useAntdTable: USE_REACT_QUERY,
  useFusionTable: USE_REACT_QUERY,
  usePagination: USE_REACT_QUERY,
  useInfiniteScroll: USE_REACT_QUERY,
  useLocalStorageState: USE_ZUSTAND,
  useSessionStorageState: USE_ZUSTAND,
  useCookieState: USE_ZUSTAND,
  useReactive: USE_ZUSTAND,
  useSetState: 'Use `useState` or a Zustand store.',
};

const findBan = (source) =>
  Object.keys(BANNED_MODULES).find(
    (name) => source === name || source.startsWith(`${name}/`) || source.startsWith(`${name}.`),
  );

const preferredLibrary = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          allow: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const file = toPosix(context.filename);
    const allow = firstOption(context).allow ?? {};
    const checkSource = (node, source) => {
      if (typeof source !== 'string') return;
      const name = findBan(source);
      if (!name || (allow[name] ?? []).some((fragment) => file.includes(fragment))) return;
      context.report({
        node,
        message: `\`${source}\` duplicates a library we already use. ${BANNED_MODULES[name]}`,
      });
    };
    return {
      ImportDeclaration(node) {
        checkSource(node.source, node.source.value);
        if (node.source.value !== 'ahooks') return;
        for (const specifier of node.specifiers) {
          const name = specifier.imported?.name;
          if (name && BANNED_AHOOKS[name]) {
            context.report({
              node: specifier,
              message: `\`ahooks\` \`${name}\` overlaps the stack. ${BANNED_AHOOKS[name]}`,
            });
          }
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source) checkSource(node.source, node.source.value);
      },
      ExportAllDeclaration(node) {
        checkSource(node.source, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal') checkSource(node.source, node.source.value);
      },
    };
  },
};

const DISABLE_DIRECTIVE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?\b/;
// `<directive> <rules> -- <reason>`: names the rule and says why.
const NAMED_WITH_REASON = /-disable(?:-next-line|-line)?\s+\S.*\s--\s+\S/s;
const TASK_TAG = /\b(?:TODO|FIXME|HACK|XXX)\b/;
const ISSUE_REFERENCE = /https?:\/\/\S+|#\d+/;

/**
 * A disable names the rule and says why; a task comment links the issue that tracks it. A blanket
 * disable silences this rule too, so `pnpm lint:disable` catches those with git grep.
 */
const commentHygiene = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const text = comment.value;
          if (DISABLE_DIRECTIVE.test(text)) {
            if (NAMED_WITH_REASON.test(text)) continue;
            context.report({
              node: comment,
              message:
                'A disable names the rule and says why: `oxlint-disable-next-line <rule> -- <reason>`. Prefer fixing the code.',
            });
          } else if (TASK_TAG.test(text) && !ISSUE_REFERENCE.test(text)) {
            context.report({
              node: comment,
              message:
                'TODO/FIXME needs an issue link (URL or #123); otherwise do it now or delete it.',
            });
          }
        }
      },
    };
  },
};

/**
 * Each Prisma model belongs to one module: only files under its owner paths may query it
 * (`db.tx.task.findMany`, `prisma.task.count`). Another module asks the owner's service instead,
 * so a table's rules (ownership checks, soft delete, events) live in one place.
 * Options: { owners: { model: [path prefix] }, clients: [name of the object holding the models] }.
 */
const clientName = (node) => {
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'MemberExpression' && !node.computed) return node.property.name;
  return null;
};

const prismaModelOwnership = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          owners: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
          },
          clients: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const { owners = {}, clients = ['tx', 'prisma'] } = firstOption(context);
    const file = toPosix(context.filename);
    return {
      MemberExpression(node) {
        if (node.computed || node.property.type !== 'Identifier') return;
        const model = node.property.name;
        if (model.startsWith('$') || !clients.includes(clientName(node.object))) return;
        const allowed = owners[model];
        if (!allowed) {
          context.report({
            node: node.property,
            message: `The "${model}" table has no owner. Add it to repo/prisma-model-ownership owners in .oxlintrc.json.`,
          });
          return;
        }
        if (allowed.some((prefix) => file.includes(prefix))) return;
        context.report({
          node: node.property,
          message: `The "${model}" table belongs to ${allowed.join(', ')}. Call that module's service instead of querying it here.`,
        });
      },
    };
  },
};

export default {
  meta: { name: 'repo' },
  rules: {
    'app-exception-only': appExceptionOnly,
    'comment-hygiene': commentHygiene,
    'components-only': componentsOnly,
    'endpoint-return-type': endpointReturnType,
    'hook-file': hookFile,
    'no-raw-color': noRawColor,
    'preferred-library': preferredLibrary,
    'prisma-model-ownership': prismaModelOwnership,
  },
};
