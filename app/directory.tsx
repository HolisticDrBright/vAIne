import { useMemo, useState } from 'react';
import { Alert, Linking, ScrollView, Pressable, Text, TextInput, View } from 'react-native';
import { Screen, SecondaryButton } from '@/components/AppChrome';
import { colors } from '@/theme';
import { router } from 'expo-router';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { routineFor } from '@/domain/profile/coach';
import { withProductDecision } from '@/domain/profile/localProfile';
import { budgetPreferenceLabels, requestedTagsFor } from '@/domain/recommendations/routineBuilder';
import { selectionReason } from '@/domain/catalog/selectionReason';
import sunReview from '@/data/sunReview.json';
import { directory, careAreas } from '@/data/directory';

export default function Directory() {
  const {profile,updateProfile}=useLocalProfile();
  const [area,setArea]=useState<string>('All care');
  const catalog=useMemo(()=>getRoutineCatalog(),[]);
  const options=useMemo(()=>{
    const available=new Map<string,string>();
    if(!profile.routineIntake || profile.lastCheckIn?.mode!=='live' ||
      profile.lastCheckIn.qualityDecision!=='accepted' || profile.lastCheckIn.result.professionalReview.recommended) return available;

    if(catalog.source!=='reviewed_catalog')return available;
    for(const p of catalog.products){
      if(p.catalogState!=='catalog_approved' || profile.productDecisions?.notForMe.includes(p.id))continue;
      if((profile.productDecisions?.inProtocol.length??0)>=60 && !profile.productDecisions?.inProtocol.includes(p.id))continue;
      const trial=withProductDecision(profile,p.id,'in_protocol',profile.updatedAtIso);
      const plan=routineFor(trial,catalog.products);
      const step=plan && [...plan.am,...plan.pm].find(s=>s.product?.id===p.id);
      if(step)available.set(p.id,step.matchedTags.length?'Matches a check-in goal':'Optional category choice · no direct photo match');
    }
    return available;
  },[profile,catalog]);
  const [query,search] = useState('');
  const [group,choose] = useState('All');
  const [open,expand] = useState('');
  const [limit,show] = useState(15);
  const goals=profile.lastCheckIn?.mode==='live' && profile.lastCheckIn.qualityDecision==='accepted'
    ? requestedTagsFor(profile.lastCheckIn.result):[];
  const rows = directory(new Date().toISOString(),query,['For me','Related research'].includes(group)?'All':group,area)
    .filter(({row,group:state})=>group==='For me'?options.has(row.productId)
      : group==='Related research'? ['Other care','Research'].includes(state) && row.active &&
        row.availabilityStatus!=='discontinued' && !profile.productDecisions?.notForMe.includes(row.productId)
        && row.skinConcernTags.some(tag=>goals.includes(tag)):true);
  if(group==='For me')rows.sort((a,b)=>Number(options.get(b.row.productId)?.startsWith('Matches'))-Number(options.get(a.row.productId)?.startsWith('Matches')));
  return <Screen title="All products" back>
    <Text style={{color:colors.muted}}>Search the full research index. Only routine candidates can enter a plan, subject to your preferences. Check the current label before use.</Text>
    <SecondaryButton label="Open area routines" onPress={()=>router.push('/area-care')}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {careAreas.map(a=><Pressable key={a} accessibilityRole="button" accessibilityState={{selected:a===area}}
        style={{padding:14,borderRadius:18,marginRight:6,backgroundColor:area===a?colors.sageWash:colors.panel}}
        onPress={()=>{setArea(a);show(15);expand('');}}>
        <Text style={{color:colors.text}}>{a}</Text>
      </Pressable>)}
    </ScrollView>
    <TextInput accessibilityLabel="Search brand, product or ingredient" placeholder="Brand, product or ingredient"
      placeholderTextColor={colors.muted} value={query} onChangeText={q=>{search(q);show(15);}}
      style={{color:colors.text,padding:16,borderRadius:16,backgroundColor:colors.panel}}/>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {['All','For me','Routine','Other care','Related research','Research','On hold'].map(g=>
        <Pressable key={g} accessibilityRole="button" accessibilityState={{selected:g===group}}
          onPress={()=>{choose(g);show(15);}} style={{padding:13,borderRadius:18,backgroundColor:g===group?colors.sageWash:colors.panel}}>
          <Text style={{color:colors.text}}>{g}</Text></Pressable>)}
    </View>
    <Text style={{color:colors.muted}} accessibilityLiveRegion="polite">{rows.length} records · Tap a product for details</Text>
    {group==='Related research' && <Text style={{color:colors.muted}}>These entries share a topic with your latest live check-in. They have not passed personal safety or budget checks. For research only.</Text>}
    {group==='For me' && profile.routineIntake && <SecondaryButton
      label={'Edit preferences · '+budgetPreferenceLabels[profile.routineIntake.budgetPreference]}
      onPress={()=>router.navigate('/routine-intake')}/>}
    {group==='For me' && <Text style={{color:colors.muted}}>Each choice is checked separately against your latest live check-in, preferences and routine limits. Prioritizing one can replace another step. Complete a live check-in and preferences to see choices.</Text>}
    {rows.slice(0,limit).map(({row,group:state,reason,source,items,price})=>{
      const label=sunReview.find(s=>s.id===row.productId)?.label;
      const product=catalog.products.find(p=>p.id===row.productId && p.catalogState==='catalog_approved');
      return (
      <Pressable key={row.productId} accessibilityRole="button" accessibilityState={{expanded:open===row.productId}}
        onPress={()=>expand(open===row.productId?'':row.productId)}
        style={{backgroundColor:colors.panel,padding:18,borderRadius:18,gap:6}}>
        <Text style={{color:colors.muted}}>{state} · {row.market} · {row.brand}</Text>
        <Text style={{color:colors.text,fontSize:19,fontFamily:'Georgia'}}>{row.productName}</Text>
        {price && <Text style={{color:colors.muted}}>{price}</Text>}
        {open===row.productId && <>
          <Text style={{color:colors.text}}>{options.get(row.productId)??(product?selectionReason(product,profile):reason)}</Text>
          {options.has(row.productId) && <SecondaryButton label={profile.productDecisions?.inProtocol.includes(row.productId)?'View routine':'Prioritize in my routine'}
            onPress={async()=>{
              if(!profile.productDecisions?.inProtocol.includes(row.productId))
                await updateProfile((current,at)=>withProductDecision(current,row.productId,'in_protocol',at));
              router.navigate('/routine');
            }}/>}
          {group==='Related research' && <Text style={{color:colors.muted}}>Shared topics · {row.skinConcernTags.filter(tag=>goals.includes(tag)).map(tag=>tag.replace('appearance.','').replaceAll('_',' ')).join(', ')}</Text>}
          <Text style={{color:colors.muted}}>{source}</Text>
          {label && <SecondaryButton label="Read US Drug Facts" onPress={()=>void Linking.openURL(label).catch(()=>Alert.alert('Check the package','The label could not be opened.'))}/>}
          <Text selectable style={{color:colors.text,lineHeight:21}}>{items.join(', ') || 'No formula on file'}</Text>
        </>}
      </Pressable>);})}
    {rows.length>limit && <SecondaryButton label="Show more" onPress={()=>show(limit+15)}/>}
    <SecondaryButton label="Reset filters" onPress={()=>{search('');choose('All');show(15);setArea('All care');expand('');}}/>
  </Screen>;
}
