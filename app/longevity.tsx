import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, PrimaryButton, Screen, SecondaryButton } from '@/components/AppChrome';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { toDateKey } from '@/domain/profile/planStreak';
import { keys, metrics, review, saveReading, tier, type Metric } from '@/domain/profile/studio';
import { colors } from '@/theme';

function date(at:string) { return new Date(at).toLocaleDateString(); }
function delta(n:number) { return (n>0?'+':'')+Number(n.toFixed(1)); }

export default function Longevity() {
  const { profile, status, updateProfile } = useLocalProfile();
  const [key,setKey] = useState<Metric>('overall');
  const [offset,setOffset] = useState(0);
  const now = new Date();
  const month = new Date(now.getFullYear(),now.getMonth()+offset,1);
  const summary = review(profile,toDateKey(month).slice(0,7));
  const rows = profile.readings ?? [];
  const latest = rows[0];
  const history = rows.filter(r=>r.model===latest.model && r.prompt===latest.prompt).slice().reverse();
  const check = profile.lastCheckIn;
  const saved = rows.some(r=>Date.parse(r.at)===Date.parse(check?.completedAtIso ?? ''));
  const catalog = getRoutineCatalog();
  return <Screen title="Skin longevity" back>
    <View style={{backgroundColor:colors.panel,padding:20,borderRadius:24,gap:12}}>
      <Text style={{color:colors.gold,letterSpacing:2,fontSize:12}}>VISIBLE CHANGES</Text>
      <Text style={{fontSize:30,fontFamily:'Georgia',color:colors.text}}>{metrics[key]}</Text>
      <Text style={{color:colors.text}}>{latest ? date(latest.at)+'   ·   '+latest.scores[key]+' / 100' : 'Save a live check-in to start your history.'}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {keys.map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:key===k}} onPress={()=>setKey(k)}
          style={{padding:13,borderRadius:18,marginRight:6,backgroundColor:k===key?colors.sageWash:colors.cream}}>
          <Text style={{color:colors.text}}>{metrics[k]}</Text></Pressable>)}
      </ScrollView>
      {history.length>0 && <ScrollView horizontal>
        {history.map(r=><View key={r.at} style={{width:94,height:154,alignItems:'center',justifyContent:'flex-end',gap:5}}>
          <Text style={{color:colors.text}}>{r.scores[key]}</Text>
          <View style={{height:Math.max(2,r.scores[key]),width:30,borderRadius:9,backgroundColor:colors.gold}}/>
          <Text style={{fontSize:12,color:colors.muted}}>{date(r.at)}</Text>
        </View>)}
      </ScrollView>}
      <Text style={{color:colors.muted}}>Repeat in the same light, at the same distance and angle. A small score change can reflect camera variation. Charts group the same model and prompt. These scores do not measure biological age.</Text>
    </View>
    <InfoCard title="Your private history" body="Save up to 60 sets of scores, dates and analysis versions on this device. The oldest rolls off first. No photos are added here. Guest history is visible to others using this profile."/>
    {check?.mode==='live' && check.qualityDecision==='accepted' && !saved &&
      <PrimaryButton disabled={status!=='ready'} label="Save latest scores on device" onPress={()=>{setOffset(0);void updateProfile(saveReading);}}/>}
    {saved && <Text style={{color:colors.text}}>Latest scores saved</Text>}
    <SecondaryButton label="Start a guided photo check-in" onPress={()=>router.navigate('/skin')}/>
    <SecondaryButton label="Compare progress photos" onPress={()=>router.navigate('/compare')}/>
    <InfoCard title={month.toLocaleDateString(undefined,{month:'long',year:'numeric'})+' review'}
      body={summary.days+' routine days logged · '+summary.rows.length+' saved check-ins\n\n'+
      (summary.changes.length ? date(summary.first.at)+' to '+date(summary.latest.at)+' · score changes\n'+
       summary.changes.map(c=>metrics[c.key]+'   '+delta(c.change)+(Math.abs(c.change)<5?' · small shift, recheck':' · confirm in similar light')).join('\n') :
       'Save comparable check-ins on two different days this month for changes.')+'\n\n'+summary.next}/>
    <SecondaryButton label="Previous month" onPress={()=>setOffset(offset-1)}/>
    {offset<0 && <SecondaryButton label="Next month" onPress={()=>setOffset(offset+1)}/>}
    <SecondaryButton label="Adjust routine and exclusions" onPress={()=>router.navigate('/routine-intake')}/>
    <InfoCard title="Luxury versus value" body="Value caps each item at $50. Balanced searches all prices. Luxury uses items above $50. Your budget and exclusions still apply. USD package prices only. Missing steps make subtotals unequal. Price does not measure effectiveness."/>
    {check?.mode==='live' && profile.routineIntake && catalog.source==='reviewed_catalog'
      ? [false,null,true].map(high=>{
        const result=tier(profile,catalog.products,high);
        return <InfoCard key={String(high)} title={(high===null?'Balanced · mixed prices':high?'Luxury':'Value')+(result?.count?' · $'+(result.total/100).toFixed(2)+' to buy':'')}
          body={result?.count ? result.lines.join('\n\n') : 'No priced matches under your current settings.'}/>;
      }) : <Text style={{color:colors.text}}>A live check-in, saved routine preferences and a reviewed catalog are needed for pricing.</Text>}
    <SecondaryButton label="Open my skincare cabinet" onPress={()=>router.navigate('/shelf')}/>
    {!!rows.length && <SecondaryButton label="Clear score history" onPress={()=>Alert.alert('Clear saved scores?', 'Your latest check-in and photos are separate.',[
      {text:'Cancel',style:'cancel'}, {text:'Clear',style:'destructive',onPress:()=>void updateProfile((p,at)=>({...p,readings:undefined,updatedAtIso:at}))}
    ])}/>}
  </Screen>;
}
