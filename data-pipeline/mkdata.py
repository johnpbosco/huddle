import csv,json,sys,collections
D=sys.argv[1]
AB="ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LA MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB TEN WAS".split()
idx={a:i for i,a in enumerate(AB)}
G={'QB':'QB','RB':'RB','FB':'RB','WR':'WR','TE':'TE','K':'K','P':'K','DE':'DL','DT':'DL','NT':'DL','OLB':'LB','ILB':'LB','MLB':'LB','LB':'LB','CB':'DB','FS':'DB','SS':'DB','S':'DB','DB':'DB'}
dep=list(csv.DictReader(open(D+'/depth.csv')))
latest={}
for x in dep:
    t=x['team'];latest[t]=max(latest.get(t,''),x['dt'])
rank={}
for x in dep:
    if x['dt']!=latest[x['team']]:continue
    k=x['gsis_id'];r=int(x['pos_rank'] or 9)
    rank[k]=min(rank.get(k,99),r)
ros=collections.defaultdict(list)
for x in csv.DictReader(open(D+'/rosters.csv')):
    if x['status']!='ACT' or x['team'] not in idx:continue
    g=G.get(x['depth_chart_position']) or G.get(x['position'])
    if not g:continue
    ros[idx[x['team']]].append([x['full_name'],g,x['jersey_number'],rank.get(x['gsis_id'],50),x['depth_chart_position']])
out={}
for t,l in ros.items():
    l.sort(key=lambda r:(r[1],r[3]))
    out[t]=[[n,g,num,r,dp] for n,g,num,r,dp in l]
games=[]
for x in csv.DictReader(open(D+'/games.csv')):
    if x['season']!='2026' or x['away_team'] not in idx:continue
    games.append([int(x['week']),x['gameday'],idx[x['away_team']],idx[x['home_team']],int(x['away_score']) if x['away_score'] else None,int(x['home_score']) if x['home_score'] else None,x['game_type']])
json.dump({'asof':max(latest.values())[:10],'ros':out,'games':games},open('data.json','w'),separators=(',',':'))
print(len(out),sum(len(v) for v in out.values()),len(games))
s=out[28];print([r for r in s if r[1] in('QB','RB','WR','TE')][:14])
