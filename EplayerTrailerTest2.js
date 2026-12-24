var u = $request.url;
var q = u.indexOf("?") >= 0 ? u.slice(u.indexOf("?")) : "(无参数) " + u;
$notification.post("Eplayer预告片测试", q, $response.body ? $response.body.slice(0, 120) : "");
$done({});
