import app,sqlite3,json,tempfile,io,uuid,secrets,os
from pathlib import Path
from unittest.mock import patch
from datetime import datetime
class Clock(datetime):
    instant=datetime(2026,12,25,15,14,tzinfo=app.MOSCOW)
    @classmethod
    def now(cls,*args):return cls.instant
def call(path,data=None,cookie='',code=200):
 body=json.dumps(data).encode()
 env={'PATH_INFO':'/api/'+path,'REQUEST_METHOD':'GET' if data is None else 'POST','wsgi.input':io.BytesIO(body),'CONTENT_LENGTH':str(len(body)),'CONTENT_TYPE':'application/json','HTTP_COOKIE':cookie}
 res=[]
 result=json.loads(b''.join(app.application(env,lambda status,h:res.extend([status,dict(h)]))))
 assert int(res[0][:3])==code,(path,res[0],result)
 return result,res[1].get('Set-Cookie','').split(';')[0]
with tempfile.TemporaryDirectory() as tmp,patch.object(app,'datetime',Clock):
 app.DB_PATH=Path(tmp)/'test.db'
 password=secrets.token_urlsafe(20)
 app.KITCHEN_HASH=app.hash_password(password)
 with app.db() as c:
  c.executescript(Path('schema.sql').read_text(encoding='utf8').replace("status TEXT NOT NULL DEFAULT 'accepted' CHECK(status IN ('accepted','preparing','ready','cancelled')),",""))
  c.execute("INSERT INTO users VALUES(1,'old','test@example.test','-')")
  c.execute("INSERT INTO orders VALUES(1,1,'test',1,'x','x','x','x',10)")
 app.init_db()
 with app.db() as c:assert c.execute("select status from orders").fetchone()[0]=='ready'
 def signup(n):return call('register',dict(email=n+'@example.test',password=password,name='Test'),code=201)[1]
 a,b=signup('a'),signup('b')
 k=call('login',dict(email=app.KITCHEN_EMAIL,password=password))[1]
 assert call('me',cookie=k)[0]['kitchen']
 call('kitchen',cookie=a,code=403)
 order=dict(name='Test',phone='0000000000',address='Example',delivery_time='asap',items=[dict(id='ichiraku',quantity=2)],request_id=str(uuid.uuid4()))
 def submit():return call('orders',order,a,201)[0]['id']
 def status(c,t,n=200):call('orders/status',dict(id=oid,status=t),c,n)
 oid=submit()
 assert submit()==oid
 assert '15:44' in call('orders',cookie=a)[0][0]['delivery_time']
 app.init_db()
 assert call('orders',cookie=a)[0][0]['status_code']=='accepted'
 status(b,'cancelled',409)
 status(a,'ready',403)
 status(a,'cancelled')
 status(k,'preparing',409)
 order['request_id']=str(uuid.uuid4())
 oid=submit()
 status(k,'ready',409)
 status(k,'preparing')
 status(a,'cancelled',409)
 status(k,'ready')
 assert not call('kitchen',cookie=k)[0]
 assert [o['status_code'] for o in call('orders',cookie=a)[0]]==['ready','cancelled']
 order['request_id']=str(uuid.uuid4())
 order['delivery_time']=app.delivery_slots()[1]['id']
 Clock.instant=Clock.instant.replace(minute=31)
 call('orders',order,a,422)
 order['delivery_time']=app.delivery_slots()[-1]['id']
 for h in [22,23,0,9]:
  Clock.instant=Clock.instant.replace(hour=h)
  assert app.delivery_slots()==[]
  call('orders',order,a,422)
 print("OK")