import {mountAssistant} from '/inner/journal/assistant-entry.js';
const details=mountAssistant(document.getElementById('meal-ai'),'meals','饮食',async()=>{
  const file=input.files[0];
  if(!file)return {说明:'未选择餐食记录，可按问题中描述的饮食回答。'};
  if(file.size>120*1024*1024)throw Error('备份超过 120 MB，请直接在问题里描述要分析的餐食。');
  const data=JSON.parse(await file.text());
  if(data.format!=='meal-notes-v1'||!Array.isArray(data.meals))throw Error('请选择朝夕食记「设置与备份」导出的完整 JSON。');
  return data.meals.slice().sort((a,b)=>String(b.eatenAt).localeCompare(String(a.eatenAt))).slice(0,14).map(m=>({
    用餐时间:m.eatenAt,餐次:m.kind,食用比例:m.consumed,
    食物:(m.foods||[]).slice(0,30).map(f=>({名称:f.name,份量:f.portion,能量下限:f.low,能量上限:f.high}))
  }));
});
const label=document.createElement('label');label.style.display='block';label.textContent='可选：选择食记 JSON 备份，分析最近 14 餐，仅提取文字记录。';
const input=document.createElement('input');input.type='file';input.accept='.json,application/json';label.append(input);details.append(label);
