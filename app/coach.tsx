import { useState } from 'react';
import { TextInput } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { auditShelf, routineFor } from '@/domain/profile/coach';

export default function Coach() {
  const { profile } = useLocalProfile();
  const [question, setQuestion] = useState('');
  const catalog = getRoutineCatalog();
  const products = catalog.source === 'reviewed_catalog' ? catalog.products : [];
  const audit = auditShelf(profile.shelf ?? [], products);
  const plan = routineFor(profile, products);
  const q = question.toLowerCase();
  const changes = profile.timeline
    ?.slice(0, 5)
    .map((event) => new Date(event.at).toLocaleDateString() + ' · ' + event.text);
  function answer() {
    if (/overlap|duplicate|together|combine/.test(q))
      return (
        audit.pairs.join('. ') ||
        'No duplicate signature actives found among identified items. Unverified formulas and other interactions still need review.'
      );
    if (/own|shelf|missing/.test(q))
      return (
        'You have ' +
        (profile.shelf?.length ?? 0) +
        ' items saved. ' +
        (audit.gaps.length
          ? 'Missing categories · ' + audit.gaps.join(', ')
          : 'All basic categories are represented.') +
        ' Coverage alone does not establish suitability.'
      );
    if (/change|introduced|history|last week/.test(q))
      return changes?.join('\n') || 'Your timeline has no changes yet.';
    if (/spend|cost|budget|price/.test(q))
      return 'Set a per-item and total limit in routine preferences. New products need verified prices to fit a cap. Open comparisons to check options.';
    if (/morning|evening|tonight|routine/.test(q)) {
      if (!plan) return 'Complete a check-in and routine preferences first.';
      const steps = /morning/.test(q) ? plan.am : plan.pm;
      return (
        (profile.lastCheckIn?.mode === 'live' ? 'Your plan' : 'Fictional sample') +
        '\n' +
        steps.map((s) => s.title + ' · ' + (s.product?.productName ?? s.instruction)).join('\n')
      );
    }
    return 'I can look up your saved steps, overlaps, budget rules and recent changes. Try one of the questions below.';
  }
  return (
    <Screen title="Routine coach" back>
      <InfoCard
        title="On-device guide"
        body="Answers use your saved plan and catalog rules. Questions stay on this device."
      />
      <TextInput
        accessibilityLabel="Question about your routine"
        placeholder="What should I use tonight?"
        value={question}
        onChangeText={setQuestion}
        style={{ padding: 14, borderWidth: 1, borderRadius: 16 }}
      />
      {question.length > 0 && <InfoCard title="From your records" body={answer()} />}
      {[
        'What is my morning routine?',
        'What should I use tonight?',
        'What is missing from my shelf?',
        'Which products overlap?',
        'What changed recently?',
        'How does my budget work?',
      ].map((q) => (
        <SecondaryButton key={q} label={q} onPress={() => setQuestion(q)} />
      ))}
      <SecondaryButton label="Compare products" onPress={() => router.push('/compare-products')} />
    </Screen>
  );
}
