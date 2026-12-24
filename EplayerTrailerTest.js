$notification.post("Eplayer预告片测试", $request.url, $response.body ? $response.body.slice(0, 200) : "");
$done({});
