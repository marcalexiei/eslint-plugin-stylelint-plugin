import type { TSESTree } from '@typescript-eslint/types';

/**
 * The slice of the linter's rule API the rules read, declared structurally
 * so that no linter has to be installed for the types to resolve.
 */

type NodeOrToken = TSESTree.Node | TSESTree.Token;

interface ScopeDefinitionOf<TType extends string, TNode> {
  readonly type: TType;
  readonly name: TSESTree.Node;
  readonly node: TNode;
}

type RuleFunction<TNode = never> = (node: TNode) => void;

type RuleListenerSelectors = {
  [TNode in TSESTree.Node as `${TNode['type']}`]?: RuleFunction<TNode>;
};

interface RuleFix {
  range: Readonly<TSESTree.Range>;
  text: string;
}

interface RuleFixer {
  replaceTextRange: (range: Readonly<TSESTree.Range>, text: string) => RuleFix;
}

interface ReportDescriptor<TMessageIds extends string> {
  readonly node: NodeOrToken;
  readonly messageId: TMessageIds;
  readonly data?: Readonly<Record<string, unknown>>;
  readonly fix?: ReportFixFunction | null;
}

/** Only the definition kinds the rules tell apart are narrowed. */
type ScopeDefinition =
  | ScopeDefinitionOf<'Variable', TSESTree.VariableDeclarator>
  | ScopeDefinitionOf<
      | 'CatchClause'
      | 'ClassName'
      | 'FunctionName'
      | 'ImplicitGlobalVariable'
      | 'ImportBinding'
      | 'Parameter'
      | 'TSEnumMemberName'
      | 'TSEnumName'
      | 'TSModuleName'
      | 'Type',
      TSESTree.Node
    >;

interface ScopeReference {
  readonly identifier: TSESTree.Identifier | TSESTree.JSXIdentifier;
  /** Set on a write that initializes the variable (`const a = 1`). */
  readonly init?: boolean;
  /** The value written, when there is one. */
  readonly writeExpr?: TSESTree.Node | null;
  isWrite: () => boolean;
}

export type FunctionNode =
  TSESTree.ArrowFunctionExpression | TSESTree.FunctionDeclaration | TSESTree.FunctionExpression;

export type ReportFixFunction = (fixer: RuleFixer) => ReadonlyArray<RuleFix> | RuleFix | null;

export interface ScopeVariable {
  readonly name: string;
  readonly defs: ReadonlyArray<ScopeDefinition>;
  readonly references: ReadonlyArray<ScopeReference>;
}

export interface Scope {
  readonly set: ReadonlyMap<string, ScopeVariable>;
  readonly upper: Scope | null;
}

export interface SourceCode {
  getAllComments: () => ReadonlyArray<TSESTree.Comment>;
  getLastToken: (node: TSESTree.Node) => TSESTree.Token | null;
  getScope: (node: TSESTree.Node) => Scope;
  getText: (node?: NodeOrToken) => string;
  getTokenBefore: (nodeOrToken: NodeOrToken) => TSESTree.Token | null;
  getTokens: (node: TSESTree.Node) => ReadonlyArray<TSESTree.Token>;
  getTokenAfter: (
    nodeOrToken: NodeOrToken,
    filter?: (token: TSESTree.Token) => boolean,
  ) => TSESTree.Token | null;
}

interface RuleContext<TMessageIds extends string> {
  readonly sourceCode: Readonly<SourceCode>;
  report: (descriptor: ReportDescriptor<TMessageIds>) => void;
}

/** Node listeners by type, and any other selector as a catch-all. */
type RuleListener = RuleListenerSelectors & Record<string, RuleFunction | undefined>;

interface RuleMeta<TMessageIds extends string> {
  type: 'layout' | 'problem' | 'suggestion';
  docs: { description: string; url?: string };
  messages: Record<TMessageIds, string>;
  schema: [];
  fixable?: 'code' | 'whitespace';
}

export interface RuleModule<TMessageIds extends string> {
  name: string;
  meta: RuleMeta<TMessageIds>;
  defaultOptions: [];
  create: (context: Readonly<RuleContext<TMessageIds>>) => RuleListener;
}
