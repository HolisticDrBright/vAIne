import { colors } from '@/theme';
import { router } from 'expo-router';
import { ShelfDetails } from '@/components/ShelfDetails';
import { auditShelf } from '@/domain/profile/coach';
import { useMemo, useState } from 'react';
import { explainLabel } from '@/domain/profile/studio';
import { overlaps } from '@/domain/recommendations/eligibility';
import { Pressable, Text, TextInput, View } from 'react-native';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { recordEvent, type LocalProfile } from '@/domain/profile/localProfile';
import { useLocalProfile } from '@/state/LocalProfileContext';

type ShelfItem = NonNullable<LocalProfile['shelf']>[number];
const categories = {
  cleanse: 'Cleanser',
  hydrate: 'Moisturizer',
  protect: 'Sun protection',
  support: 'Targeted care',
  weekly: 'Weekly care',
} as const;

export default function ShelfScreen() {
  const { profile, status, updateProfile } = useLocalProfile();
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<ShelfItem['slot']>('cleanse');
  const catalog = useMemo(() => getRoutineCatalog(), []);
  const shelf = profile.shelf ?? [];
  const periods = ['AM','PM','Both','Occasional'] as const;
  const [filter,setFilter] = useState<'All'|'AM'|'PM'|'Occasional'|'Unsorted'>('All');
  const visible = shelf.filter(item => filter==='All' || (filter==='Unsorted' ? !item.period :
    item.period===filter || (item.period==='Both' && filter!=='Occasional')));
  const known = catalog.source==='reviewed_catalog' ? catalog.products : [];
  const ingredients = (id:string|null) => known.find(p=>p.id===id)?.ingredients ?? [];
  function intelligence(item:ShelfItem) {
    const list = ingredients(item.productId);
    if (!list.length) return 'No recorded ingredients. Photograph the label to check it.';
    const others = shelf.filter(s=>s.name!==item.name && !(s.period==='AM' && item.period==='PM') &&
      !(s.period==='PM' && item.period==='AM')).flatMap(s=>ingredients(s.productId));
    const avoid = profile.routineIntake?.avoidIngredients.filter(a=>overlaps([a],list)) ?? [];
    return [...(avoid.length ? ['Matches your exclusions · '+avoid.join(', ')] : []),
      ...explainLabel(list.join(', '),others.join(', ')), 'Recorded ingredients · '+list.join(', '),
      'Records may be partial. Confirm the package before use.'].join('\n\n');
  }
  const audit = auditShelf(shelf, catalog.products);
  const name = query.trim();
  const valid = name.length > 0 && !/(?:https?:|file:|data:image|base64|"uri")/i.test(name);
  const matches =
    valid && catalog.source === 'reviewed_catalog'
      ? catalog.products
          .filter((p) => (p.brandName + ' ' + p.productName).toLowerCase().includes(name.toLowerCase()))
          .slice(0, 8)
      : [];
  const add = (item: ShelfItem) => {
    void updateProfile((current, now) => {
      const items = current.shelf ?? [];
      if (items.length >= 100 || items.some((entry) => entry.name.toLowerCase() === item.name.toLowerCase()))
        return current;
      return recordEvent({ ...current, shelf: [...items, item] }, now, 'Added to shelf · ' + item.name);
    });
    setQuery('');
  };
  return (
    <Screen title="Skincare cabinet" back>
      <InfoCard
        title="Use what you own"
        body="Search for a product or enter its name and category. Eligible catalog matches get priority within a routine step. Manually entered formulas stay unverified."
      />
      <SecondaryButton label="Photograph products or check ingredients" onPress={() => router.navigate('/scan')} />
      {shelf.length > 0 && (
        <InfoCard
          title="Shelf coverage"
          body={[
            audit.gaps.length
              ? 'Categories absent · ' + audit.gaps.join(', ')
              : 'All three basic categories are present.',
            ...audit.pairs,
            'Coverage describes inventory only. Unverified formulas need review.',
          ].join(' ')}
        />
      )}
      <SecondaryButton
        label="Compare products and spending"
        onPress={() => router.push('/compare-products')}
      />
      {status === 'ready' && shelf.length < 100 ? (
        <>
          <TextInput placeholderTextColor={colors.muted}
            accessibilityLabel="Product name"
            placeholder="Brand or product name"
            value={query}
            maxLength={100}
            onChangeText={setQuery}
            style={{ color:colors.text, padding: 14, borderWidth: 1, borderRadius: 10 }}
          />
          {matches.map((p) => (
            <SecondaryButton
              key={p.id}
              label={'Add ' + p.brandName + ' ' + p.productName}
              onPress={() =>
                add({
                  name: (p.brandName + ' ' + p.productName).slice(0, 100),
                  slot: p.routineSlot,
                  productId: p.id,
                })
              }
            />
          ))}
          {valid ? (
            <View>
              <Text style={{color:colors.text}}>Category for manual entry</Text>
              {(Object.keys(categories) as ShelfItem['slot'][]).map((key) => (
                <SecondaryButton
                  key={key}
                  label={(slot === key ? '✓ ' : '') + categories[key]}
                  onPress={() => setSlot(key)}
                />
              ))}
              <SecondaryButton
                label="Save unverified product"
                onPress={() => add({ name, slot, productId: null })}
              />
            </View>
          ) : null}
        </>
      ) : null}
      {shelf.length === 0 ? <Text style={{color:colors.text}}>Your shelf is empty.</Text> : null}
      <SecondaryButton label="Edit ingredient preferences" onPress={()=>router.navigate('/routine-intake')}/>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}>
        {(['All','AM','PM','Occasional','Unsorted'] as const).map(f=>
          <Pressable key={f} accessibilityRole="button" accessibilityState={{selected:filter===f}}
            onPress={()=>setFilter(f)} style={{padding:13,borderRadius:18,backgroundColor:f===filter?colors.sageWash:colors.panel}}>
            <Text style={{color:colors.text}}>{f}</Text>
          </Pressable>)}
      </View>
      {!visible.length && !!shelf.length && <Text style={{color:colors.text}}>No items in this group yet. Choose All to assign products.</Text>}
      {visible.map((item) => (
        <View key={item.name}>
          <InfoCard
            title={item.name}
            body={
              categories[item.slot] + (item.productId ? ' · Catalog identity only' : ' · Unverified formula')
            }
          />
          <Text style={{color:colors.text}}>My schedule · {item.period ?? 'Unsorted'}</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
            {periods.map(period=><Pressable key={period} accessibilityRole="button"
              accessibilityState={{selected:item.period===period}}
              onPress={()=>void updateProfile((current,at)=>({...current,updatedAtIso:at,
                shelf:current.shelf?.map(s=>s.name===item.name?{...s,period:s.period===period?undefined:period}:s)}))}
              style={{padding:14,borderRadius:16,backgroundColor:item.period===period?colors.sageWash:colors.panel}}>
              <Text style={{color:colors.text}}>{period}</Text></Pressable>)}
          </View>
          <InfoCard title="Ingredient intelligence" body={intelligence(item)}/>
          <ShelfDetails item={item} product={catalog.products.find((p) => p.id === item.productId)} />
          <SecondaryButton
            label={'Remove ' + item.name}
            onPress={() =>
              void updateProfile((current, now) =>
                recordEvent(
                  { ...current, shelf: (current.shelf ?? []).filter((entry) => entry.name !== item.name) },
                  now,
                  'Removed from shelf · ' + item.name,
                ),
              )
            }
          />
        </View>
      ))}
    </Screen>
  );
}
