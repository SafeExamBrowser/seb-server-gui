---
paths:
  - "client/**/*"
---

# Code organisation

This project is in a transition phase. Not all code is organised in the way we want yet. The following instructions win over what you encounter
on the filesystem if they clash:

- We build self contained components. Each component can contain its own `types.ts`, `components` folder for subcomponents, `composables` etc.
  `client/src/pages/(app)/exam-template/create/` is a good example.
- Components / composables that are used in several places are stored globally (see `client/src/components` / `client/src/composables`).
  `client/src/components/widgets/breadCrumb/BreadCrumb.vue` is a good example.
- Components / composables should be stored as local as possible, but as global as necessary.

# Best practice

- TypeScript:
  - Avoid manual typecasts like `as FooBar`. Properly cast the types and fulfill their requirements.
  - Don't use `any`.
  - Use `undefined`. Do not use `null`.
  - Prefer the optional shorthand `param?: T` over `param: T | undefined` (for function parameters and object fields).
    Order function parameters so optional ones come last, instead of widening an optional to `| undefined`.
  - Avoid explicitly stating types (e.g. when defining a variable, as return values of functions or when using generics),
    if they can be automatically derived.
- Coding Style:
  - Prefer early returns over nested `if` conditions.
  - Avoid one lined if conditions. If conditions should always be multi line and use brackets.
  - Avoid inline event handlers like `@change="(id) => fooBar(id)" in the template`. Prefer a named event handler like `const handleChange = ...`
    in the component setup.
  - Event handlers should always be prefixed with `handle`, e.g. `handleChange`
- Don't start component names with `V`. This is reserved for Vuetify by convention.
- Prefer the "Vue composition API" over the "Vue options API".
- Routing: when generating urls for Vuetify components with a `to` property (e.g. `v-list-item`, `v-btn`, ...), you
  must always use the `typedTo` helper function so type safety is ensured.
- Server state goes through TanStack Query: one `use<X>Query` / `use<X>Mutation` hook per backend operation in the page's `api/`
  folder (in `client/src/composables` when several pages share it), calling the domain service in `client/src/services`.
  Nothing else calls the service. Services call the generated SDK (`client/src/api/seb-server/generated`); only the
  authentication and screen proctoring services still use `client/src/services/apiService.ts`.
- Server data: show what comes in, never send it back (the GUI is updated independently of the backend, which holds old
  data). A value the GUI wouldn't accept when saving is an **invalid value** (`client/CONTEXT.md`): unknown, of the wrong
  type, missing, or breaking a save rule.
  - Services read an entity with `readEntity` (`client/src/services/errors/wireCodec.ts`). It returns a `Readable<T>`
    (`client/src/models/invalidValue.ts`): each top-level field holds its value or an `InvalidValue`. Only a response of
    the wrong shape fails the read.
  - Read views show an invalid value as it came in, with `InvalidValueMarker`. A detail page announces its invalid
    values once per visit with `useInvalidValuesToast`.
  - A save is built with `toWritable`, so it never sends an invalid value. Never replace a field with a fallback value,
    and never leave a field out of a save (the backend writes absent fields as `NULL`).
  - Edit forms enable Save by changes only, show a field holding an invalid value red from the moment they open, and
    send nothing while a field is invalid.
  - A box whose save would send an invalid value its form can't fix is disabled, with the tooltip from `editGate` that
    says where to fix it. Each page keeps that "where to fix" record next to it (e.g.
    `client/src/pages/(app)/exam/[id]/invalidValuesArea.ts`).
  - Gate actions on allow-lists of known values, not deny-lists.
  - Areas not converted yet still decode with `decodeWire` / `decodePage` / `decodeRows` and `tolerantEnum`
    (`client/src/models/codecs.ts`): an unknown enum value shows as "Unknown (…)" (`enumValueLabel`), and any other
    field issue fails the read.
- Avoid writing custom CSS. Use Vuetify utility classes whenever possible.
- Comments:
  - Make sure, existing comments are updated when the underlying code is updated
  - Only delete existing comments if they became irrelevant by a code change
  - Only add new comments if _absolutely_ needed. The code must be easy to read and self documenting and if it is, we need no comments.
- When writing Pinia Stores, prefer "Setup Stores" over "Option Stores".
  `client/src/pages/(app)/exam-template/create/composables/store/useScreenProctoringStore.ts` is a good example.
- i18n:
  - Use `i18n.global.t`; only `<script setup>` may use `useI18n()`; templates use `$t`.
  - Every en.json key must appear verbatim in `client/src` — grep-based unused-key sweeps delete
    keys they can't find. So: no template-literal keys (`$t("supervisors.title")`, never
    `$t(`${prefix}.title`)`), no prefix props or prefix-baking `t` wrappers (components take full
    keys or translated strings), and for runtime values use a `Record<Value, string>` of full
    static keys, named with an `_I18N_KEYS` suffix (see `TYPE_LABEL_I18N_KEYS` in
    `client/src/components/widgets/clientGroupsTable/types.ts`).
