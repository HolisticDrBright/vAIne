import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Screen, SecondaryButton } from '@/components/AppChrome';
import { colors } from '@/theme';
import { directory } from '@/data/directory';

export default function Directory() {
  const [query,search] = useState('');
  const [group,choose] = useState('All');
  const [open,expand] = useState('');
  const [limit,show] = useState(15);
  const rows = directory(new Date().toISOString(),query,group);
  return <Screen title="All products" back>
    <Text style={{color:colors.muted}}>Search the full research index. Only routine candidates can enter a plan, subject to your preferences. Check the current label before use.</Text>
    <TextInput accessibilityLabel="Search brand, product or ingredient" placeholder="Brand, product or ingredient"
      placeholderTextColor={colors.muted} value={query} onChangeText={q=>{search(q);show(15);}}
      style={{color:colors.text,padding:16,borderRadius:16,backgroundColor:colors.panel}}/>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {['All','Routine','Other care','Research','On hold'].map(g=>
        <Pressable key={g} accessibilityRole="button" accessibilityState={{selected:g===group}}
          onPress={()=>{choose(g);show(15);}} style={{padding:13,borderRadius:18,backgroundColor:g===group?colors.sageWash:colors.panel}}>
          <Text style={{color:colors.text}}>{g}</Text></Pressable>)}
    </View>
    <Text style={{color:colors.muted}} accessibilityLiveRegion="polite">{rows.length} records · Tap a product for details</Text>
    {rows.slice(0,limit).map(({row,group:state,reason,source,items})=>
      <Pressable key={row.productId} accessibilityRole="button" accessibilityState={{expanded:open===row.productId}}
        onPress={()=>expand(open===row.productId?'':row.productId)}
        style={{backgroundColor:colors.panel,padding:18,borderRadius:18,gap:6}}>
        <Text style={{color:colors.muted}}>{state} · {row.market} · {row.brand}</Text>
        <Text style={{color:colors.text,fontSize:19,fontFamily:'Georgia'}}>{row.productName}</Text>
        {open===row.productId && <>
          <Text style={{color:colors.text}}>{reason}</Text>
          <Text style={{color:colors.muted}}>{source}</Text>
          <Text selectable style={{color:colors.text,lineHeight:21}}>{items.join(', ') || 'No formula on file'}</Text>
        </>}
      </Pressable>)}
    {rows.length>limit && <SecondaryButton label="Show more" onPress={()=>show(limit+15)}/>}
    <SecondaryButton label="Reset filters" onPress={()=>{search('');choose('All');show(15);}}/>
  </Screen>;
}
