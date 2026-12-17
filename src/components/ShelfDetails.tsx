import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { SecondaryButton, InfoCard } from './AppChrome';
import { daysSince, toggleUse, type Item } from '@/domain/profile/coach';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { toDateKey } from '@/domain/profile/planStreak';
import { recordEvent } from '@/domain/profile/localProfile';
import {
  assessProductEvidence,
  ingredientEvidenceGradeLabels,
} from '@/domain/recommendations/evidenceRanking';
import type { ProductCandidate } from '@/domain/recommendations/eligibility';
import { colors } from '@/theme';

export function ShelfDetails({ item, product }: { item: Item; product?: ProductCandidate }) {
  const { profile, updateProfile } = useLocalProfile();
  const [expanded, setExpanded] = useState(false);
  const [price, setPrice] = useState(item.cost?.toString() ?? '');
  const [duration, setDuration] = useState(item.duration?.toString() ?? '');
  const [expiry, setExpiry] = useState(item.expires ?? '');
  const [message, setMessage] = useState('');
  const key = 'shelf-' + (item.productId ?? item.name);
  const uses = profile.uses?.filter((use) => use.key === key) ?? [];
  const used = uses.some((use) => use.day === toDateKey(new Date()));
  const due = item.duration && item.opened ? item.duration - daysSince(item.opened) : null;
  const evidence = product && assessProductEvidence(product);
  const save = (open: boolean) => {
    if (
      (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) ||
      (duration && (!Number.isInteger(Number(duration)) || Number(duration) < 1)) ||
      (expiry &&
        (!/^\d{4}-\d\d-\d\d$/.test(expiry) ||
          !Number.isFinite(Date.parse(expiry)) ||
          new Date(expiry).toISOString().slice(0, 10) !== expiry))
    ) {
      setMessage('Check the cost, whole days and expiry date.');
      return;
    }
    void updateProfile((current, now) =>
      recordEvent(
        {
          ...current,
          shelf: current.shelf?.map((x) =>
            x.name !== item.name
              ? x
              : {
                  ...x,
                  opened: open ? toDateKey(new Date(now)) : x.opened,
                  cost: price ? Number(price) : undefined,
                  duration: duration ? Number(duration) : undefined,
                  expires: expiry || undefined,
                },
          ),
        },
        now,
        (open ? 'Opened · ' : 'Updated · ') + item.name,
      ),
    );
    setMessage('Details saved.');
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: colors.muted }}>
        {uses.length ? 'Last logged ' + uses[0].day : 'No use logged'}
        {due !== null ? (due <= 0 ? ' · Check supply' : ' · About ' + due + ' days left') : ''}
        {item.expires ? ' · Expiry ' + item.expires : ''}
      </Text>
      <SecondaryButton
        label={used ? '✓ Used today · undo' : 'Log use today'}
        onPress={() => void updateProfile((current, now) => toggleUse(current, now, key, item.name))}
      />
      <SecondaryButton
        label={expanded ? 'Close details' : 'Ingredients, cost and refill'}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded && (
        <>
          {product && evidence && (
            <InfoCard
              title={ingredientEvidenceGradeLabels[evidence.grade]}
              body={
                'Recorded ingredients · ' +
                product.ingredients.join(', ') +
                '. Ingredient evidence alone cannot predict your results.'
              }
            />
          )}
          {item.cost !== undefined && item.duration && (
            <Text style={{color:colors.text}}>Estimated monthly cost · ${((30 * item.cost) / item.duration).toFixed(2)}</Text>
          )}
          {[
            ['Price paid in USD', price, setPrice],
            ['Estimated days per bottle', duration, setDuration],
            ['Expiry YYYY-MM-DD', expiry, setExpiry],
          ].map(([label, value, set]) => (
            <TextInput placeholderTextColor={colors.muted}
              key={String(label)}
              accessibilityLabel={String(label)}
              placeholder={String(label)}
              value={String(value)}
              onChangeText={set as (v: string) => void}
              style={{ color:colors.text, padding: 12, borderColor: colors.line, borderWidth: 1 }}
            />
          ))}
          <SecondaryButton label="Save details" onPress={() => save(false)} />
          <SecondaryButton label="Opened a new bottle today" onPress={() => save(true)} />
          <Text accessibilityLiveRegion="polite">{message}</Text>
        </>
      )}
    </View>
  );
}
