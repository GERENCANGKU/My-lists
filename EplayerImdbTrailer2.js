var url = $request.url;
function done(o){ $done(o||{}); }
if (url.indexOf("tmdb.eplayerx.com") >= 0) {
  var m = url.match(/\/tmdb\/(movie|tv)\/trailers\?id=(\d+)/);
  if (!m) { done(); }
  else {
    var prop = m[1] === "movie" ? "P4947" : "P4983";
    var q = 'SELECT ?imdb WHERE { ?item wdt:' + prop + ' "' + m[2] + '". ?item wdt:P345 ?imdb. }';
    var wurl = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q);
    $httpClient.get({url: wurl, headers: {"User-Agent": "Mozilla/5.0"}}, function(e1, r1, b1){
      try {
        $notification.post("Eplayer预告片调试","wikidata返回",(b1||"").slice(0,150)); var imdb = JSON.parse(b1).results.bindings[0].imdb.value;
        var gql = {query: 'query{title(id:"' + imdb + '"){primaryVideos(first:10){edges{node{id name{value} contentType{id} playbackURLs{url displayName{value}}}}}}}'};
        $httpClient.post({url: "https://api.graphql.imdb.com/", headers: {"Content-Type": "application/json", "Referer": "https://www.imdb.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"}, body: JSON.stringify(gql)}, function(e2, r2, b2){
          try {
            $notification.post("Eplayer预告片调试","imdb返回 "+imdb,(b2||"").slice(0,150)); var edges = JSON.parse(b2).data.title.primaryVideos.edges;
            var pick = null;
            for (var i = 0; i < edges.length; i++) {
              var n = edges[i].node;
              var isTrailer = (n.contentType && /trailer/i.test(n.contentType.id || "")) || /trailer/i.test((n.name && n.name.value) || "");
              var urls = n.playbackURLs || [];
              for (var j = 0; j < urls.length; j++) {
                if (/\.m3u8/.test(urls[j].url)) { if (isTrailer) { pick = urls[j].url; break; } if (!pick) pick = urls[j].url; }
              }
              if (pick && isTrailer) break;
            }
            if (pick) {
              var map = {};
              try { map = JSON.parse($persistentStore.read("eplayer_imdb_map") || "{}"); } catch(e){}
              try {
                var resp = JSON.parse($response.body);
                (resp.youtube || []).forEach(function(id){ map[id] = pick; });
              } catch(e){}
              map["__last__"] = pick;
              $persistentStore.write(JSON.stringify(map), "eplayer_imdb_map");
              $notification.post("Eplayer预告片", "已换成 IMDb 源", imdb);
            }
          } catch(e){}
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
