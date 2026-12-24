var url = $request.url;
function done(o){ $done(o||{}); }
if (url.indexOf("tmdb.eplayerx.com") >= 0) {
  var m = url.match(/\/tmdb\/(movie|tv)\/trailers\?id=(\d+)/);
  if (!m) { done(); }
  else {
    var prop = m[1] === "movie" ? "P4947" : "P4983";
    var q = 'SELECT ?imdb WHERE { ?item wdt:' + prop + ' "' + m[2] + '". ?item wdt:P345 ?imdb. }';
    var wurl = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q);
    $httpClient.get({url: wurl, headers: {"User-Agent": "Mozilla/5.0", "Accept": "application/sparql-results+json"}}, function(e1, r1, b1){
      try {
        var imdb = JSON.parse(b1).results.bindings[0].imdb.value;
        $httpClient.get({url: "https://www.imdb.com/title/" + imdb + "/", headers: {"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15", "Accept-Language": "en-US"}}, function(e2, r2, b2){
          try {
            var html = (b2 || "").replace(/\\u0026/g, "&").replace(/\\\//g, "/");
            var mm = html.match(/https:\/\/imdb-video\.media-imdb\.com\/[^"\\ ]+\.m3u8[^"\\ ]*/);
            if (mm) {
              var pick = mm[0];
              var map = {};
              try { map = JSON.parse($persistentStore.read("eplayer_imdb_map") || "{}"); } catch(e){}
              try { (JSON.parse($response.body).youtube || []).forEach(function(id){ map[id] = pick; }); } catch(e){}
              map["__last__"] = pick;
              $persistentStore.write(JSON.stringify(map), "eplayer_imdb_map");
              $notification.post("Eplayer预告片", "已换成 IMDb 源", imdb);
            } else {
              $notification.post("Eplayer预告片调试", "IMDb页面没找到视频 " + imdb, "状态" + (r2 && r2.status) + " 长度" + (b2 || "").length);
            }
          } catch(e){ $notification.post("Eplayer预告片调试", "解析失败", String(e)); }
          done();
        });
      } catch(e){ done(); }
    });
  }
} else if (url.indexOf("youtubei/v1/player") >= 0) {
  try {
    var body = JSON.parse($response.body);
    var vid = body.videoDetails && body.videoDetails.videoId;
    var map2 = JSON.parse($persistentStore.read("eplayer_imdb_map") || "{}");
    var target = (vid && map2[vid]) || map2["__last__"];
    if (target && body.streamingData) {
      body.streamingData.hlsManifestUrl = target;
      done({body: JSON.stringify(body)});
    } else done();
  } catch(e){ done(); }
} else done();
