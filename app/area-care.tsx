import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { InfoCard, Screen, PrimaryButton, SecondaryButton } from '@/components/AppChrome';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { toDateKey } from '@/domain/profile/planStreak';
import { areas, areaOptions, deviceGuide, stepsForArea, toggleArea, type Area, type Period } from '@/domain/profile/areaCare';
import sunscreens from '@/data/sunReview.json';
import { consumerCatalogEntries } from '@/data/consumerCatalog';
import { catalogEntrySchema } from '@/domain/catalog/catalogEntry';
import { formatPrice } from '@/domain/recommendations/presentation';
import { getProductUseProtocol } from '@/data/productUseProtocols';

const catalog=consumerCatalogEntries.flatMap(raw=>{
  const parsed=catalogEntrySchema.safeParse(raw);
  return parsed.success?[parsed.data]:[];
});
function Choice({label,onPress,selected}:{label:string;onPress:()=>void;selected:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress}
    style={{padding:14,borderRadius:22,backgroundColor:selected?colors.sageWash:colors.panel,
      borderWidth:1,borderColor:selected?colors.gold:colors.panel}}>
    <Text style={{color:colors.text,fontWeight:selected?'700':'400'}}>{label}</Text></Pressable>;
}
export default function AreaCare(){
  const {profile,updateProfile,status}=useLocalProfile();
  const [area,setArea]=useState<Area>('Neck & chest');
  const [period,setPeriod]=useState<Period>(new Date().getHours()<16?'AM':'PM');
  const [outdoor,setOutdoor]=useState(false);
  const [tool,chooseTool]=useState<'microcurrent_device'|'red_light_device'>('red_light_device');
  const [ack,confirm]=useState(false);
  const [message,setMessage]=useState('');
  const device=deviceGuide(profile,tool);
  const steps=area==='Devices'?[]:stepsForArea(area,period,outdoor);
  const now=new Date();
  const options=areaOptions(area,period,outdoor,profile,catalog,now.toISOString());
  const done=profile.areaChecks?.day===toDateKey(now)?profile.areaChecks.done:[];
  const key=(index:number)=>'care-'+areas.indexOf(area)+'-'+period.toLowerCase()+'-'+index;
  const completed=steps.filter((_,i)=>done.includes(key(i))).length;
  return <Screen title="Area routines" back>
    <Text style={{color:colors.muted}}>Choose the area you want to care for. These guides use your choices and saved preferences. A face photo cannot assess other areas.</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>
      {areas.map(a=><Choice key={a} label={a} selected={a===area} onPress={()=>{setArea(a);confirm(false);setMessage('');}}/>)}
    </View>
    {area==='Devices'?<>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
        <Choice label="Red light" selected={tool==='red_light_device'} onPress={()=>{chooseTool('red_light_device');confirm(false);}}/>
        <Choice label="Microcurrent" selected={tool==='microcurrent_device'} onPress={()=>{chooseTool('microcurrent_device');confirm(false);}}/>
      </View>
      <InfoCard title="Before using your device" body="Use only the model and treatment areas covered in your manual. Review its age limits, contraindications and permitted settings. Skip a session if unsure. Facial sessions do not extend to the neck or body."/>
      <SecondaryButton label={tool==='red_light_device'?'HigherDOSE face mask instructions':'ZIIP HALO instructions'}
        onPress={()=>void Linking.openURL(tool==='red_light_device'?'https://higherdose.com/products/red-light-face-mask':'https://ziipbeauty.com/products/ziip-halo-microcurrent-device')
          .catch(()=>setMessage('Unable to open manufacturer guidance. Refer to your device manual.'))}/>
      {!!message && <Text style={{color:colors.muted}}>{message}</Text>}
      {device.technique?<>
        <InfoCard title={device.technique.name} body={device.technique.skipNote}/>
        <InfoCard title="Preparation" body={tool==='red_light_device'?'Start with clean, dry skin and follow the manual’s eye protection instructions.':'Use the specified conductive gel. Keep away from the eyes and throat.'}/>
        <Choice label={ack?'Manual reviewed ✓':'I reviewed my manual and no restrictions apply'} selected={ack} onPress={()=>confirm(!ack)}/>
        <PrimaryButton label="Open guided facial session" disabled={!ack}
          onPress={()=>{confirm(false);router.push({pathname:'/technique-session',params:{id:device.technique.id}});}}/>
      </>:<InfoCard title="Session paused" body={device.pause??'Check safety preferences.'}/>}
      <InfoCard title="After the session" body="Follow the device cleaning instructions. Stop if you experience discomfort or irritation. Microneedling is excluded from home sessions."/>
    </>:<>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
        {(['AM','PM'] as const).map(t=><Choice key={t} label={t==='AM'?'Morning':'Evening'} selected={t===period} onPress={()=>setPeriod(t)}/>)}
        {period==='AM' && ['Body','Sun care','Neck & chest'].includes(area) &&
          <Choice label="Swimming or sweating" selected={outdoor} onPress={()=>setOutdoor(!outdoor)}/>}
      </View>
      <View style={{backgroundColor:colors.panel,padding:18,borderRadius:22,gap:14}}>
        <Text style={{color:colors.gold,fontSize:12,letterSpacing:2}}>{period}   ·   {completed} OF {steps.length} TODAY</Text>
        <Text style={{color:colors.text,fontFamily:'Georgia',fontSize:28}}>{area}</Text>
        {steps.map((text,i)=><Pressable key={key(i)} accessibilityRole="checkbox"
          accessibilityState={{checked:done.includes(key(i))}} disabled={status!=='ready'}
          onPress={()=>void updateProfile((p,at)=>toggleArea(p,at,key(i)))}
          style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:46}}>
          <Text style={{fontSize:23,color:colors.gold}}>{done.includes(key(i))?'✓':'○'}</Text>
          <Text style={{flex:1,color:colors.text,fontSize:16,lineHeight:23}}>{text}</Text>
        </Pressable>)}
      </View>
      {area==='Sun care' && <InfoCard title="Check the label" body="Choose the correct face or body formula. The water-resistance interval is a separate limit. Reapply immediately after towel drying. Avoid damaged skin and keep sunscreen out of eyes."/>}
      <InfoCard title={options.length?'Options for this area':'Category guidance only'}
        body={!profile.routineIntake?'Save your safety and budget preferences to see eligible options.':options.length?
          'Each option is checked individually, separate from your facial shopping total. Choose only what you need. Confirm the label and use area before applying.':
          'No named option fits this area, time and current preferences. You can follow the steps with a suitable product you already own.'}/>
      {options.map(row=>{
        const label=sunscreens.find(s=>s.id===row.productId)?.label;
        const source=getProductUseProtocol({id:row.productId,brandName:row.brand,productName:row.productName,routineSlot:row.routineSlot});
        return <View key={row.productId} style={{gap:6}}>
          <InfoCard title={row.brand+' · '+row.productName} body={[
            formatPrice(row.approximatePriceCents,row.currencyCode),
            row.productKind==='body'?'Body use only':area==='Sun care'?'Face use':'',
            row.category.toLowerCase().includes('sunscreen') || row.routineSlot==='protect'
              ?row.sourceNotes?.caution||'Follow Drug Facts.':source.application
          ].filter(Boolean).join(' · ')}/>
          {label && <SecondaryButton label="Review US Drug Facts" onPress={()=>void Linking.openURL(label).catch(()=>setMessage('Unable to open the label. Check your package.'))}/>}
          <Text style={{color:colors.muted}} selectable>{row.keyIngredients.join(', ')}</Text>
        </View>;
      })}
      <SecondaryButton label="Browse the full catalog" onPress={()=>router.navigate('/directory')}/>
      <SecondaryButton label="Sun protection guidance" onPress={()=>void Linking.openURL('https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen').catch(()=>setMessage('Could not open guidance. Check your connection.'))}/>
      {!!message && <Text style={{color:colors.muted}}>{message}</Text>}
    </>}
    <SecondaryButton label="Edit safety, tools and budget" onPress={()=>router.push('/routine-intake')}/>
  </Screen>;
}
