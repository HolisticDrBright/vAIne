import { requireOptionalNativeModule } from 'expo';
import { explainPlan } from '@/domain/profile/concierge';
import { colors } from '@/theme';
import { useState } from 'react';
import { TextInput, Text, View } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { auditShelf, routineFor, daysSince } from '@/domain/profile/coach';

const model = requireOptionalNativeModule<{ coachTopic?: (q: string) => Promise<string> }>(
  'VaineFaceDetection',
);
export default function Coach() {
  const { profile } = useLocalProfile();
  const [question, setQuestion] = useState('');
  const catalog = getRoutineCatalog();
  const products = catalog.source === 'reviewed_catalog' ? catalog.products : [];
  const audit = auditShelf(profile.shelf ?? [], products);
  const plan = routineFor(profile, products);
  const [thread, setThread] = useState<{ question: string; response: string }[]>([]);
  const [working, setWorking] = useState(false);
  async function ask(prompt=question) {
    const input = prompt.trim();
    if (!input || working) return;
    setWorking(true);
    const context = thread
      .slice(-1)
      .map((t) => t.question)
      .join('')
      .slice(-300);
    const direct = explainPlan(input,context,profile,products,plan);
    const topic = direct ? undefined : await model
      ?.coachTopic?.('Previous: ' + context + ' Latest: ' + input)
      .catch(() => undefined);
    const route =
      topic &&
      ['morning', 'evening', 'overlap', 'shelf', 'budget', 'history', 'refill', 'progress'].includes(topic)
        ? topic
        : input;
    setThread((t) => [...t.slice(-5), { question: input, response: direct ?? answer(route) }]);
    setQuestion('');
    setWorking(false);
  }
  const changes = profile.timeline
    ?.slice(0, 5)
    .map((event) => new Date(event.at).toLocaleDateString() + ' · ' + event.text);
  function answer(input: string) {
    const q = input.toLowerCase();
    if (/refill|restock|running low/.test(q)) {
      const due = (profile.shelf ?? []).filter(
        (item) => item.opened && item.duration && daysSince(item.opened) >= item.duration,
      );
      return due.length
        ? 'Check remaining supply: ' + due.map((d) => d.name).join(', ')
        : 'No refills due from recorded estimates. Add opening dates and durations on your shelf.';
    }
    if (/progress|consistency/.test(q)) {
      const days = new Set(
        profile.uses?.filter((u) => daysSince(u.day) >= 0 && daysSince(u.day) < 7).map((u) => u.day),
      );
      return 'You logged ' + days.size + ' of the last 7 days. Review photos and reflections in Progress.';
    }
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
      <View style={{backgroundColor:colors.panel,borderRadius:24,padding:22,gap:10}}>
        <Text style={{color:colors.gold,fontSize:11,letterSpacing:2}}>PRIVATE SESSION</Text>
        <Text style={{color:colors.text,fontSize:30,fontFamily:'Georgia'}}>Your skin, explained</Text>
        <Text style={{color:colors.muted}}>{profile.shelf?.length??0} shelf items · {plan ? (profile.lastCheckIn?.mode==='live'?'Personal routine':'Sample routine'):'No plan yet'}</Text>
      </View>
      <InfoCard
        title="On-device guide"
        body="On supported iPhones, Apple Intelligence identifies your topic. Answers use saved records and fixed rules. This guide cannot assess medical concerns. Questions stay on this device."
      />
      {thread.map((t, i) => (
        <InfoCard key={i} title={t.question} body={t.response} />
      ))}
      <TextInput returnKeyType="send" onSubmitEditing={()=>void ask()}
        maxLength={500}
        editable={!working}
        placeholderTextColor={colors.muted}
        accessibilityLabel="Question about your routine"
        placeholder="What should I use tonight?"
        value={question}
        onChangeText={setQuestion}
        style={{
          color: colors.text,
          borderColor: colors.line,
          padding: 14,
          borderWidth: 1,
          borderRadius: 16,
        }}
      />
      <SecondaryButton label={working ? 'Checking…' : 'Ask coach'} onPress={() => void ask()} />
      {thread.length > 0 && <SecondaryButton label="Clear conversation" onPress={() => setThread([])} />}
      {[
        'Why did you choose my moisturizer?',
        'Is there a cheaper cleanser?',
        'What ingredients are in my serum?',
        'What is my morning routine?',
        'What should I use tonight?',
        'What is missing from my shelf?',
        'Which products overlap?',
        'What changed recently?',
        'How does my budget work?',
      ].map((q) => (
        <SecondaryButton key={q} label={q} onPress={() => void ask(q)} />
      ))}
      <SecondaryButton label="Compare products" onPress={() => router.push('/compare-products')} />
    </Screen>
  );
}
