// Regenerate account data and SVG components from Home. Docs owns its runtime
// menu types, translations and validator. Keep navigation.json independent of Home releases.
// Usage: node scripts/sync-home-navigation.cjs /absolute/path/to/frontend/home
const fs = require('node:fs');
const path = require('node:path');
const source = process.argv[2];
if (!source || !path.isAbsolute(source)) throw new Error('Pass the absolute Home repository path');
const destination = path.resolve(__dirname, '../docs_source/.vitepress/theme/navigation');
fs.mkdirSync(destination, {recursive:true});
fs.copyFileSync(path.join(source, 'src/components/Navigation/mobileAccountMenu.ts'), path.join(destination, 'mobileAccountMenu.ts'));
const esbuild = require(path.join(source,'node_modules/esbuild'));
// Home keeps its search glyph inline in the header; read that JSX rather than
// substituting the similarly named icon-library component.
const ts = require(path.join(source, 'node_modules/typescript'));
const headerPath = path.join(source, 'src/pages/Home/header.tsx');
const header = ts.createSourceFile(headerPath, fs.readFileSync(headerPath, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let searchSvg;
function findSearchSvg(node) {
  if (ts.isJsxElement(node) && node.openingElement.tagName.getText(header) === 'button') {
    const isSearchTrigger = node.openingElement.attributes.properties.some(attribute =>
      ts.isJsxAttribute(attribute) && attribute.name.getText(header) === 'ref' &&
      attribute.initializer && attribute.initializer.getText(header) === '{searchTriggerRef}');
    if (isSearchTrigger) {
      const svg = node.children.find(child => ts.isJsxElement(child) && child.openingElement.tagName.getText(header) === 'svg');
      if (svg) searchSvg = svg.getText(header);
    }
  }
  ts.forEachChild(node, findSearchSvg);
}
findSearchSvg(header);
if (!searchSvg) throw new Error('Home header search SVG not found');
const entry = `import React from 'react'; import {renderToStaticMarkup} from 'react-dom/server'; import * as AccountIcons from '${path.join(source,'src/components/Icons')}'; import {mobileAccountIconNames} from '${path.join(source,'src/components/Navigation/mobileAccountMenu.ts')}'; import {navigationIcons} from '${path.join(source,'src/components/Navigation/icons.ts')}'; import {IconMenu,IconDesktop,IconPerformance,IconBilling,IconSetting_03,IconGuide,Shutdown,Web,IconGithub,Checked} from '${path.join(source,'src/components/Icons')}'; import {IconChevron_up_down} from '${path.join(source,'src/components/Icons/IconChevron_up_down')}'; import {ChevronDown,Sun,Moon} from 'lucide-react'; import {CloseOutlined} from '@ant-design/icons'; export const chromeIcons = Object.fromEntries(Object.entries({menu:IconMenu,chevron:ChevronDown,close:CloseOutlined,light:Sun,dark:Moon,system:IconDesktop}).map(([name,Icon]) => [name,renderToStaticMarkup(React.createElement(Icon,{width:16,height:16}))])); export const mobileAccountIcons = Object.fromEntries(mobileAccountIconNames.map(name => [name,renderToStaticMarkup(React.createElement(AccountIcons[name],{width:16,height:16}))])); export const accountIcons = Object.fromEntries(Object.entries({dashboard:IconPerformance,billing:IconBilling,settings:IconSetting_03,guide:IconGuide,shutdown:Shutdown,switchChevron:IconChevron_up_down,checked:Checked}).map(([name,Icon]) => [name,renderToStaticMarkup(React.createElement(Icon,{width:16,height:16}))])); export const headerIcons = {search:renderToStaticMarkup(${searchSvg}),language:renderToStaticMarkup(React.createElement(Web,{width:16,height:16})),github:renderToStaticMarkup(React.createElement(IconGithub,{width:18,height:18}))}; export const icons = Object.fromEntries(Object.entries(navigationIcons).map(([name, Icon]) => [name,renderToStaticMarkup(React.createElement(Icon,{width:16,height:16}))]));`;
const bundle = esbuild.buildSync({stdin:{contents:entry,resolveDir:source,sourcefile:'export-navigation-icons.tsx',loader:'tsx'},bundle:true,alias:{'@':path.join(source,'src')},platform:'node',format:'cjs',write:false,tsconfigRaw:{compilerOptions:{jsx:'react'}},logLevel:'silent'});
const exported = {exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(exported,exported.exports,require);
const {load} = require('cheerio');
const {parse} = require('vue/compiler-sfc');
const componentNames = {
  navigation: {
    models: 'Icon3dmodels', agent: 'IconAgent', library: 'IconNavigationLibrary',
    insurance: 'IconInsurance', subscription: 'IconSubscriptionWallet',
    builderPricing: 'IconSubscriptionWallet', wallet: 'IconPay_as_you_go', chat: 'IconChat_studio',
    image: 'IconImage_studio', video: 'IconVideo_studio', quickstart: 'IconQuickstart', docs: 'IconDocs',
    endpoints: 'IconEndpoints', integration: 'IconIntegration', skills: 'IconAgent_regular',
    blog: 'IconPdf', content: 'IconChangelog', campaign: 'IconCampaign', roadmap: 'IconMap', help: 'IconHelp', icons: 'IconComponent', zenmux: 'Logo_1',
  },
  account: {dashboard: 'IconPerformance', billing: 'IconBilling', settings: 'IconSetting_03', guide: 'IconGuide', shutdown: 'Shutdown', switchChevron: 'IconChevron_up_down', checked: 'Checked'},
  chrome: {menu: 'IconMenu', chevron: 'IconNavigationChevronDown', close: 'IconNavigationClose', light: 'IconThemeLight', dark: 'IconThemeDark', system: 'IconDesktop'},
  header: {search: 'IconHeaderSearch', language: 'Web', github: 'IconGithub'},
};
Object.assign(componentNames.account, Object.fromEntries(Object.keys(exported.exports.mobileAccountIcons).map(name => [name, name])));
Object.assign(exported.exports.accountIcons, exported.exports.mobileAccountIcons);
const markupGroups = {
  navigation: exported.exports.icons, account: exported.exports.accountIcons,
  chrome: exported.exports.chromeIcons, header: exported.exports.headerIcons,
};
const iconsDirectory = path.resolve(destination, '../icons');
fs.mkdirSync(iconsDirectory, {recursive: true});
const imports = [];
const records = [];
let generatedCount = 0;
for (const [group, names] of Object.entries(componentNames)) {
  const members = [];
  for (const [name, componentName] of Object.entries(names)) {
    const markup = markupGroups[group][name];
    if (!markup) throw new Error('Missing Home icon: ' + group + '/' + name);
    const $ = load(markup, {xml: true});
    const svg = $('svg').first();
    if (!svg.length || !svg.children().length) throw new Error('Empty Home icon: ' + componentName);
    const filename = path.join(iconsDirectory, componentName + '.vue');
    let existing = '';
    if (fs.existsSync(filename)) {
      existing = fs.readFileSync(filename, 'utf8');
      const {descriptor, errors} = parse(existing, {filename});
      if (errors.length || !descriptor.template) throw new Error('Invalid existing icon component: ' + filename);
      const existingSvg = load(descriptor.template.content, {xml: true})('svg').first();
      // Preserve public default dimensions for other consumers of the existing icon.
      for (const dimension of ['width', 'height']) {
        const value = existingSvg.attr(dimension);
        if (value) svg.attr(dimension, value);
      }
    }
    svg.attr('aria-hidden', 'true').attr('focusable', 'false').attr('v-bind', '$attrs');
    const body = `<!-- Generated by scripts/sync-home-navigation.cjs from Home. Regenerate instead of hand editing. -->
<template>
  ${$.xml(svg).replace('v-bind="&#x24;attrs"', 'v-bind="$attrs"')}
</template>

<script lang="ts">
export default { name: '${componentName}', inheritAttrs: false };
</script>
`;
    if (existing !== body) fs.writeFileSync(filename, body);
    generatedCount++;
    imports.push(`import ${componentName} from '../icons/${componentName}.vue';`);
    members.push(`  ${name}: ${componentName},`);
  }
  const type = {navigation: 'NavigationIconName', account: 'AccountIconName', chrome: 'ChromeIconName', header: 'HeaderIconName'}[group];
  records.push(`export const ${group}Icons: Record<${type}, Component> = {\n${members.join('\n')}\n};`);
}
const iconModule = `// Generated by scripts/sync-home-navigation.cjs from Home icon components.
// Import each Vue component directly; regenerate instead of hand editing.
import type { Component } from 'vue';
import type { NavigationIconName } from './config';
${[...new Set(imports)].join('\n')}
export type AccountIconName = ${Object.keys(componentNames.account).map(name => JSON.stringify(name)).join(' | ')};
export type ChromeIconName = 'menu' | 'chevron' | 'close' | 'light' | 'dark' | 'system';
export type HeaderIconName = 'search' | 'language' | 'github';
${records.join('\n')}
`;
const modulePath = path.join(destination, 'icons.ts');
if (!fs.existsSync(modulePath) || fs.readFileSync(modulePath, 'utf8') !== iconModule) fs.writeFileSync(modulePath, iconModule);
console.log('Synced mobile account menu and ' + generatedCount + ' individual Vue icon components');
