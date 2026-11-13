"""Idempotent authored dialogue corrections for the presentation sweep."""
import json
from pathlib import Path
path=Path(__file__).with_name('voice-script.json');data=json.loads(path.read_text())
reflections={
'mace':['Compassion still requires resolve.','A commander answers for every order.','I trust discipline over certainty.','We cannot protect people we refuse to hear.','The Council must see what happened here.'],
'aayla':['Look after the people behind us.','I learned patience far from home.','My troopers know I stand with them.','There is courage in choosing kindness.','Listen beyond the sound of battle.'],
'kit':['There is always another current.','Breathe. Find your balance.','I prefer a clear head to a grand entrance.','A little humour helps the nerves.','The tide turns when we move together.'],
'kiadi':['Two dangers can share one cause.','Reason must survive our fears.','We need the whole account.','Haste can hide a second threat.','I will consider what we have learned.'],
'luminara':['Balance is maintained, not given.','Attachment must not cloud our duty.','Composure gives others courage.','I must trust the path before me.','Acceptance need not mean surrender.'],
'shaakti':['The youngest among us still need guidance.','A teacher must also listen.','Kamino taught me the weight of duty.','Each life deserves more than a number.','Endurance begins with a steady breath.'],
'quinlan':['Every place leaves an impression.','I know what a disguise can cost.','The shadows tell a different story.','Trust is harder to recover than information.','I would rather hear the unguarded answer.'],
'gallia':['We should hear the local account.','Diplomacy needs someone willing to listen.','A clear report can prevent a second battle.','Our allies must know we are here.','Resolve and courtesy can stand together.'],
'saesee':['I am used to reading an uncertain sky.','Instinct still needs a clear mind.','I would rather anticipate than recover.','An opening is rarely there for long.','A pilot learns to trust a steady hand.'],
'yoda':['Much to learn, a quiet place may hold.','Small, a kindness need not remain.','See beyond this moment, we must.','Judge by size, I would not.','A teacher also a student remains.'],
'plo':['My men are people, not equipment.','I will bring as many home as I can.','A calm voice can steady a squad.','The mask does not hide my concern.','No one is expendable to me.'],
'anakin':['I am better at fixing engines than waiting.','Obi-Wan would have a plan by now.','I promised I would get them home.','There must be a way to help.','I do not like leaving people behind.'],
'ahsoka':['Rex would tell me to check my flank.','I can hear my master worrying already.','Being right is not the same as being ready.','I am still learning who to trust.','The people here deserve a choice.'],
'obiwan':['A little patience would be refreshing.','I suspect Anakin would call this the easy way.','Negotiation is still worth attempting.','There is usually a less dramatic entrance.','A clear conscience helps with difficult orders.'],
}
for ident,lines in reflections.items():
 data[ident]['lines']['mission'][10:15]=lines
 data[ident]['missionContexts']=['any']*10+['calm','travel','travel','calm','escort']
for ident in ('civilian-human','civilian-kaminoan','civilian-twilek','embo'):
 data[ident]['exertion']='vocal-v1'
data['durge']['voice']='am_eric';data['durge']['pitch']=.73
data['civilian-kaminoan']['voice']='bf_lily';data['civilian-kaminoan']['pitch']=.96
for ident in ('enemy-droid','enemy-heavy','enemy-commando','enemy-droideka','enemy-magna'):
 p=data[ident];p['lines']['death']=['[Power short.]','[Metallic sputter.]','[Vocoder break.]','[Servo failure.]','[Power fades.]','[Static burst.]','[Broken circuit.]','[Motor stalls.]','[Short alarm.]','[System dies.]']
 p['electronicReactions']=True
species=['gungan','duros','moncal','quarren','neimoidian','pauan','lurmen','sullustan']
for name in species:
 data['civilian-'+name]={'name':name.title()+' resident','voice':'am_onyx','pitch':1,'mode':'alien','performance':'world-v1','lines':{'combat':['[Quiet greeting.]','[Answering murmur.]','[Conversation from shelter.]','[A worried question.]','[Reassuring reply.]','[Distant call.]','[Soft farewell.]','[Cautious greeting.]','[Relieved murmur.]','[Call to a neighbour.]'],'death':['[Startled alarm.]','[Urgent warning.]']}}
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
