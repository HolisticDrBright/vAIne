import { colors } from '@/theme';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { slots } from '@/domain/profile/coach';
import { sharedSignatureActives } from '@/domain/recommendations/routineBuilder';

export default function CompareProducts() {
  const [query, setQuery] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const catalog = getRoutineCatalog();
  const items =
    catalog.source === 'reviewed_catalog'
      ? catalog.products.filter(
          (p) => p.catalogState === 'research_only' || p.catalogState === 'catalog_approved',
        )
      : [];
  const selected = items.filter((p) => ids.includes(p.id));
  const results = items.filter(
    (p) =>
      !ids.includes(p.id) &&
      [p.brandName, p.productName, slots[p.routineSlot], ...p.ingredients]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <Screen title="Compare products" back>
      <InfoCard
        title="Pick two labels"
        body="Research previews are unapproved. Check the package for the complete current formula. Similar ingredients do not establish compatibility."
      />
      {selected.length === 2 && (
        <InfoCard
          title="Shared signature ingredients"
          body={
            sharedSignatureActives(selected[0], selected[1]).join(', ') ||
            'None identified in available records.'
          }
        />
      )}
      {selected.map((p) => {
        return (
          <SecondaryButton
            key={p.id}
            label={'Remove ' + p.productName}
            onPress={() => setIds(ids.filter((id) => id !== p.id))}
          />
        );
      })}
      {selected.map((p) => {
        const price = p.listPriceCents;
        const age = p.priceVerifiedAtIso
          ? (Date.now() - Date.parse(p.priceVerifiedAtIso)) / 86400000
          : Infinity;
        return (
          <InfoCard
            key={p.id}
            title={p.brandName + ' · ' + p.productName}
            body={[
              p.catalogState === 'catalog_approved' ? 'Approved' : 'Research preview',
              slots[p.routineSlot],
              price !== null && age >= 0 && age <= 90 && p.currencyCode === 'USD'
                ? '$' +
                  (price / 100).toFixed(2) +
                  ' · ' +
                  (price <= 2500 ? 'Budget' : price <= 7500 ? 'Midrange' : 'Premium')
                : 'Current price unavailable',
              p.ingredients.join(', ') || 'Formula unavailable',
              p.cautionNote,
            ]
              .filter(Boolean)
              .join('\n')}
          />
        );
      })}
      {ids.length < 2 && (
        <>
          <TextInput placeholderTextColor={colors.muted}
            accessibilityLabel="Search products"
            placeholder="Brand, product or ingredient"
            style={{ color:colors.text, padding: 14, borderWidth: 1, borderRadius: 16 }}
            value={query}
            onChangeText={setQuery}
          />
          {results.slice(0, 20).map((p) => (
            <SecondaryButton
              key={p.id}
              label={p.brandName + ' · ' + p.productName}
              onPress={() => {
                setIds([...ids, p.id]);
                setQuery('');
              }}
            />
          ))}
          {results.length === 0 && <InfoCard title="No matches" body="Try a shorter name." />}
        </>
      )}
    </Screen>
  );
}
