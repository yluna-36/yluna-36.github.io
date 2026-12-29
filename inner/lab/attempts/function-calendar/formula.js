(function (root) {
  'use strict';

  var MAX_LENGTH = 300;
  var hasOwn = Object.prototype.hasOwnProperty;

  var FUNCTIONS = {
    sin: { min: 1, max: 1 },
    cos: { min: 1, max: 1 },
    abs: { min: 1, max: 1 },
    sqrt: { min: 1, max: 1 },
    log: { min: 1, max: 1 },
    exp: { min: 1, max: 1 },
    floor: { min: 1, max: 1 },
    ceil: { min: 1, max: 1 },
    round: { min: 1, max: 1 },
    max: { min: 1, max: Infinity },
    min: { min: 1, max: Infinity },
    'if': { min: 3, max: 3 }
  };

  function fail(message) {
    throw new Error(message);
  }

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function isIdentStart(ch) {
    return (ch >= 'a' && ch <= 'z') ||
      (ch >= 'A' && ch <= 'Z') ||
      ch === '_';
  }

  function isIdentPart(ch) {
    return isIdentStart(ch) || isDigit(ch);
  }

  function ensureFinite(value, message) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      fail(message || '计算结果不是有限数值');
    }
    return value;
  }

  function tokenize(source) {
    var tokens = [];
    var i = 0;
    var n = source.length;

    while (i < n) {
      var ch = source.charAt(i);

      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }

      if (isDigit(ch) || (ch === '.' && isDigit(source.charAt(i + 1)))) {
        var start = i;
        if (ch === '.') {
          i += 1;
          while (i < n && isDigit(source.charAt(i))) i += 1;
        } else {
          while (i < n && isDigit(source.charAt(i))) i += 1;
          if (source.charAt(i) === '.') {
            i += 1;
            while (i < n && isDigit(source.charAt(i))) i += 1;
          }
        }
        if (source.charAt(i) === 'e' || source.charAt(i) === 'E') {
          i += 1;
          if (source.charAt(i) === '+' || source.charAt(i) === '-') i += 1;
          var expStart = i;
          while (i < n && isDigit(source.charAt(i))) i += 1;
          if (i === expStart) {
            fail('第 ' + (start + 1) + ' 个字符起：数字格式错误');
          }
        }
        if (i < n && (isIdentStart(source.charAt(i)) || source.charAt(i) === '.')) {
          fail('第 ' + (start + 1) + ' 个字符起：数字格式错误');
        }
        var raw = source.slice(start, i);
        var numValue = Number(raw);
        if (!Number.isFinite(numValue)) {
          fail('数字超出可表示范围：' + raw);
        }
        tokens.push({ type: 'num', value: numValue, pos: start });
        continue;
      }

      if (isIdentStart(ch)) {
        var identStart = i;
        i += 1;
        while (i < n && isIdentPart(source.charAt(i))) i += 1;
        tokens.push({
          type: 'ident',
          value: source.slice(identStart, i),
          pos: identStart
        });
        continue;
      }

      var two = source.substr(i, 2);
      if (two === '||' || two === '&&' || two === '==' ||
          two === '!=' || two === '<=' || two === '>=') {
        tokens.push({ type: 'op', value: two, pos: i });
        i += 2;
        continue;
      }

      if ('+-*/%^<>!'.indexOf(ch) >= 0) {
        tokens.push({ type: 'op', value: ch, pos: i });
        i += 1;
        continue;
      }

      if (ch === '(') {
        tokens.push({ type: 'lparen', value: ch, pos: i });
        i += 1;
        continue;
      }

      if (ch === ')') {
        tokens.push({ type: 'rparen', value: ch, pos: i });
        i += 1;
        continue;
      }

      if (ch === ',') {
        tokens.push({ type: 'comma', value: ch, pos: i });
        i += 1;
        continue;
      }

      fail('第 ' + (i + 1) + ' 个字符处存在非法字符“' + ch + '”');
    }

    tokens.push({ type: 'eof', value: '', pos: n });
    return tokens;
  }

  function Parser(tokens) {
    this.tokens = tokens;
    this.index = 0;
  }

  Parser.prototype.peek = function () {
    return this.tokens[this.index];
  };

  Parser.prototype.next = function () {
    return this.tokens[this.index++];
  };

  Parser.prototype.matchOp = function (op) {
    var tok = this.peek();
    if (tok.type === 'op' && tok.value === op) {
      this.index += 1;
      return true;
    }
    return false;
  };

  Parser.prototype.expectType = function (type, message) {
    var tok = this.peek();
    if (tok.type !== type) {
      fail(message);
    }
    this.index += 1;
    return tok;
  };

  Parser.prototype.parse = function () {
    if (this.peek().type === 'eof') {
      fail('公式不能为空');
    }
    var node = this.parseOr();
    if (this.peek().type !== 'eof') {
      fail('公式中存在多余内容或缺少运算符');
    }
    return node;
  };

  Parser.prototype.parseOr = function () {
    var left = this.parseAnd();
    while (this.matchOp('||')) {
      var right = this.parseAnd();
      left = { type: 'binary', op: '||', left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseAnd = function () {
    var left = this.parseEquality();
    while (this.matchOp('&&')) {
      var right = this.parseEquality();
      left = { type: 'binary', op: '&&', left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseEquality = function () {
    var left = this.parseRelational();
    var op;
    while (this.peek().type === 'op' &&
           ((op = this.peek().value) === '==' || op === '!=')) {
      this.index += 1;
      var right = this.parseRelational();
      left = { type: 'binary', op: op, left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseRelational = function () {
    var left = this.parseAdditive();
    var op;
    while (this.peek().type === 'op' &&
           ((op = this.peek().value) === '<' || op === '<=' ||
            op === '>' || op === '>=')) {
      this.index += 1;
      var right = this.parseAdditive();
      left = { type: 'binary', op: op, left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseAdditive = function () {
    var left = this.parseMultiplicative();
    var op;
    while (this.peek().type === 'op' &&
           ((op = this.peek().value) === '+' || op === '-')) {
      this.index += 1;
      var right = this.parseMultiplicative();
      left = { type: 'binary', op: op, left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseMultiplicative = function () {
    var left = this.parseUnary();
    var op;
    while (this.peek().type === 'op' &&
           ((op = this.peek().value) === '*' || op === '/' || op === '%')) {
      this.index += 1;
      var right = this.parseUnary();
      left = { type: 'binary', op: op, left: left, right: right };
    }
    return left;
  };

  Parser.prototype.parseUnary = function () {
    var tok = this.peek();
    if (tok.type === 'op' && (tok.value === '-' || tok.value === '+' || tok.value === '!')) {
      this.index += 1;
      var operand = this.parseUnary();
      return { type: 'unary', op: tok.value, operand: operand };
    }
    return this.parsePower();
  };

  Parser.prototype.parsePower = function () {
    var base = this.parsePrimary();
    if (this.matchOp('^')) {
      var exponent = this.parseUnary();
      return { type: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  };

  Parser.prototype.parsePrimary = function () {
    var tok = this.peek();

    if (tok.type === 'num') {
      this.index += 1;
      return { type: 'num', value: tok.value };
    }

    if (tok.type === 'lparen') {
      this.index += 1;
      var inner = this.parseOr();
      this.expectType('rparen', '缺少右括号');
      return inner;
    }

    if (tok.type === 'ident') {
      this.index += 1;
      var name = tok.value;
      if (this.peek().type === 'lparen') {
        var spec = hasOwn.call(FUNCTIONS, name) ? FUNCTIONS[name] : null;
        if (!spec) {
          fail('未知函数：' + name);
        }
        this.index += 1;
        var args = [];
        if (this.peek().type !== 'rparen') {
          args.push(this.parseOr());
          while (this.peek().type === 'comma') {
            this.index += 1;
            args.push(this.parseOr());
          }
        }
        this.expectType('rparen', '函数 ' + name + ' 缺少右括号');
        if (args.length < spec.min || args.length > spec.max) {
          if (spec.min === spec.max) {
            fail('函数 ' + name + ' 需要 ' + spec.min + ' 个参数');
          }
          fail('函数 ' + name + ' 至少需要 ' + spec.min + ' 个参数');
        }
        return { type: 'call', name: name, args: args };
      }
      return { type: 'var', name: name };
    }

    if (tok.type === 'eof') {
      fail('公式不完整');
    }

    fail('无法解析的符号：' + tok.value);
  };

  function readVar(vars, name) {
    if (!hasOwn.call(vars, name)) {
      fail('未知变量：' + name);
    }
    var value = vars[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      fail('变量 ' + name + ' 必须是有限数值');
    }
    return value;
  }

  function applyFunction(name, args) {
    var result;
    switch (name) {
      case 'sin': result = Math.sin(args[0]); break;
      case 'cos': result = Math.cos(args[0]); break;
      case 'abs': result = Math.abs(args[0]); break;
      case 'sqrt': result = Math.sqrt(args[0]); break;
      case 'log': result = Math.log(args[0]); break;
      case 'exp': result = Math.exp(args[0]); break;
      case 'floor': result = Math.floor(args[0]); break;
      case 'ceil': result = Math.ceil(args[0]); break;
      case 'round': result = Math.round(args[0]); break;
      case 'max': result = Math.max.apply(null, args); break;
      case 'min': result = Math.min.apply(null, args); break;
      default: fail('未知函数：' + name);
    }
    return ensureFinite(result, '函数 ' + name + ' 的结果不是有限数值');
  }

  function runNode(node, vars) {
    if (node.type === 'num') {
      return node.value;
    }

    if (node.type === 'var') {
      return readVar(vars, node.name);
    }

    if (node.type === 'unary') {
      var operand = runNode(node.operand, vars);
      if (node.op === '-') {
        return ensureFinite(-operand);
      }
      if (node.op === '+') {
        return operand;
      }
      return operand === 0 ? 1 : 0;
    }

    if (node.type === 'binary') {
      var op = node.op;
      if (op === '||') {
        var leftOr = runNode(node.left, vars);
        if (leftOr !== 0) return 1;
        return runNode(node.right, vars) !== 0 ? 1 : 0;
      }
      if (op === '&&') {
        var leftAnd = runNode(node.left, vars);
        if (leftAnd === 0) return 0;
        return runNode(node.right, vars) !== 0 ? 1 : 0;
      }

      var a = runNode(node.left, vars);
      var b = runNode(node.right, vars);

      if (op === '+') return ensureFinite(a + b);
      if (op === '-') return ensureFinite(a - b);
      if (op === '*') return ensureFinite(a * b);
      if (op === '/') {
        if (b === 0) fail('除数不能为零');
        return ensureFinite(a / b);
      }
      if (op === '%') {
        if (b === 0) fail('除数不能为零');
        return ensureFinite(a % b);
      }
      if (op === '^') return ensureFinite(Math.pow(a, b));
      if (op === '==') return a === b ? 1 : 0;
      if (op === '!=') return a !== b ? 1 : 0;
      if (op === '<') return a < b ? 1 : 0;
      if (op === '<=') return a <= b ? 1 : 0;
      if (op === '>') return a > b ? 1 : 0;
      if (op === '>=') return a >= b ? 1 : 0;
      fail('未知运算符：' + op);
    }

    if (node.type === 'call') {
      if (node.name === 'if') {
        var condition = runNode(node.args[0], vars);
        return runNode(condition !== 0 ? node.args[1] : node.args[2], vars);
      }
      var values = [];
      for (var i = 0; i < node.args.length; i += 1) {
        values.push(runNode(node.args[i], vars));
      }
      return applyFunction(node.name, values);
    }

    fail('无法执行表达式节点');
  }

  function compile(source) {
    if (typeof source !== 'string') {
      fail('公式必须是字符串');
    }
    if (source.length > MAX_LENGTH) {
      fail('公式长度不能超过 300 个字符');
    }
    var tokens = tokenize(source);
    var ast = new Parser(tokens).parse();
    return function (vars) {
      var scope = vars;
      if (scope === undefined || scope === null) {
        scope = {};
      } else if (typeof scope !== 'object' && typeof scope !== 'function') {
        fail('变量表必须是对象');
      }
      return ensureFinite(runNode(ast, scope));
    };
  }

  var api = { compile: compile };

  if (typeof module !== 'undefined' && module && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.Formula = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis :
   (typeof self !== 'undefined' ? self :
    (typeof window !== 'undefined' ? window : this)));
