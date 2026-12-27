const vscode=require('vscode');
const path=require('node:path');
const {compile,diagnostics,completions,previewHtml}=require('./core.cjs');
const {exportArt}=require('./export.cjs');
const example='format: readme-art\nversion: "0.1"\ntheme: midnight\nidentity:\n  github: octocat\n  name: Example Developer\ncomponents:\n  - type: identity\n  - type: contribution-art\n    style: blueprint\n    palette: midnight\n    year: live\n  - type: text\n    text: Building in public\n';
function activate(context){
 const collection=vscode.languages.createDiagnosticCollection('art');
 const panels=new Map(), timers=new Map();
 const isArt=doc=>doc?.languageId==='art';
 function refresh(doc){
  if(!isArt(doc))return;
  const source=doc.getText();
  const issues=diagnostics(source);
  collection.set(doc.uri,issues.map(issue=>{
   const diagnostic=new vscode.Diagnostic(new vscode.Range(doc.positionAt(issue.start),doc.positionAt(issue.end)),issue.message,vscode.DiagnosticSeverity.Error);
   diagnostic.source='ART';return diagnostic;
  }));
  const panel=panels.get(doc.uri.toString());
  if(panel)panel.webview.html=previewHtml(source);
 }
 function schedule(doc){
  if(!isArt(doc))return;
  const key=doc.uri.toString();clearTimeout(timers.get(key));
  timers.set(key,setTimeout(()=>{timers.delete(key);if(!doc.isClosed)refresh(doc);},180));
 }
 function active(){const doc=vscode.window.activeTextEditor?.document;if(!isArt(doc)){vscode.window.showInformationMessage('Open an ART document first.');return;}return doc;}
 function register(name,fn){context.subscriptions.push(vscode.commands.registerCommand('readmeArt.'+name,fn));}
 context.subscriptions.push(collection,vscode.workspace.onDidOpenTextDocument(refresh),vscode.workspace.onDidChangeTextDocument(e=>schedule(e.document)),vscode.workspace.onDidCloseTextDocument(doc=>{
  collection.delete(doc.uri);clearTimeout(timers.get(doc.uri.toString()));timers.delete(doc.uri.toString());panels.get(doc.uri.toString())?.dispose();
 }),vscode.languages.registerCompletionItemProvider({language:'art'},{
  provideCompletionItems(doc,pos){
   return completions(doc.getText(),pos.line,pos.character).map(c=>{
    const item=new vscode.CompletionItem(c.label,c.value?vscode.CompletionItemKind.Value:vscode.CompletionItemKind.Property);
    item.insertText=c.insert;const next=doc.lineAt(pos.line).text[pos.character];
    const end=next==='"'||next==="'"?pos.character+1:pos.character;
    item.range=new vscode.Range(pos.line,c.replaceFrom,pos.line,end);item.detail='ART v0.1 / v0.2 / v0.3';return item;
   });
  }
 },':',' ','"','-'),{dispose(){for(const timer of timers.values())clearTimeout(timer);for(const panel of panels.values())panel.dispose();}});
 vscode.workspace.textDocuments.forEach(refresh);
 register('new',async()=>{const provider=await vscode.window.showQuickPick(['GitHub','GitLab','GitHub repository','GitLab repository'],{placeHolder:'Choose your identity type'});if(!provider)return;const source=provider.endsWith('repository')?example.replace('0.1','0.3').replace('github: octocat',provider==='GitLab repository'?'gitlabRepository: group/project':'repository: owner/project'):provider==='GitLab'?example.replace('0.1','0.2').replace('github: octocat','gitlab: your-handle'):example;const doc=await vscode.workspace.openTextDocument({language:'art',content:source});await vscode.window.showTextDocument(doc);});
 register('validate',()=>{const doc=active();if(!doc)return;refresh(doc);if(collection.get(doc.uri)?.length)vscode.window.showWarningMessage('ART validation failed. See Problems.');else vscode.window.showInformationMessage('Valid ART document.');});
 register('preview',()=>{
  const doc=active();if(!doc)return;
  const key=doc.uri.toString(),old=panels.get(key);
  if(old){old.reveal(vscode.ViewColumn.Beside,true);refresh(doc);return;}
  const panel=vscode.window.createWebviewPanel('readmeArt.preview','ART: '+path.basename(doc.fileName),{viewColumn:vscode.ViewColumn.Beside,preserveFocus:true},{enableScripts:false,enableCommandUris:false,localResourceRoots:[],retainContextWhenHidden:false});
  panels.set(key,panel);panel.onDidDispose(()=>panels.delete(key));refresh(doc);
 });
 register('build',async()=>{
  if(!vscode.workspace.isTrusted){vscode.window.showWarningMessage('Trust this workspace before exporting files.');return;}
  const doc=active();if(!doc)return;
  try{
   const result=compile(doc.getText());
   const chosen=await vscode.window.showOpenDialog({canSelectFiles:false,canSelectFolders:true,canSelectMany:false,openLabel:'Export README.md and art.svg here',...(doc.uri.scheme==='file'?{defaultUri:vscode.Uri.file(path.dirname(doc.uri.fsPath))}:{})});
   if(!chosen?.length)return;
   if(chosen[0].scheme!=='file')throw Error('Choose a local or remote extension-host file directory.');
   const output=await exportArt(chosen[0].fsPath,result);
   vscode.window.showInformationMessage(output.changed?'ART exported: README.md and art.svg.':'ART output already up to date.');
  }catch(e){refresh(doc);vscode.window.showErrorMessage('ART compilation: '+e.message);}
 });
}
function deactivate(){}
module.exports={activate,deactivate};
